# Flivix

**A stateful, human-in-the-loop AI publishing engine that turns a creator's notes, files, and writing voice into structured, multi-theme digital books and print-ready PDFs.**

Flivix is built around a **durable, multi-tenant backend & AI pipeline** (Django/DRF, LangGraph + `AsyncPostgresSaver`, Celery, Redis Pub/Sub + Socket.IO, `pgvector`, 2-stage LLM guardrails, and WeasyPrint) paired with a Next.js 16 Studio & Reader UI.

---

## 1. What Makes Flivix Non-Trivial (Core Engineering)

Generic AI writers run a single stateless prompt and return a wall of markdown. Flivix treats book generation as a **distributed, crash-recoverable, multi-stage workflow**:

- **Durable Human-in-the-Loop (HITL) Execution:** Pauses inside LangGraph (`interrupt()`) backed by PostgreSQL checkpointing (`AsyncPostgresSaver`), persists state across restarts, and resumes via `Command(resume=...)` when the user approves or requests outline revisions.
- **2-Stage Guardrails & Soft Quarantine:** Screens both direct user prompts (`check_user_prompt`) and retrieved RAG chunks (`filter_retrieved_chunks`) using sub-millisecond deterministic regex pre-filtering (`0` LLM calls on clean chunks) followed by structured Groq LLM judges (`PromptGuardVerdict`, `ChunkAuditVerdict`). Flagged RAG chunks are soft-quarantined in PostgreSQL (`is_quarantined=True`) rather than hard-deleted.
- **Deterministic Structured Outputs:** Uses Pydantic v2 discriminated unions (`ChapterDraftSchema` across 8 block types: `prose`, `quote`, `callout`, `stat_highlight`, `comparison`, `checklist`, `code`, `diagram`) and a `@model_validator` (`enforce_single_prior`) in `ThemeGenerationOutput` to repair invalid LLM theme outputs before persistence.
- **Cross-Process Real-Time Streaming:** Decouples HTTP intake (`202 Accepted`) from Celery worker execution while streaming `ebook_step`, `chapter_status` (`generating` → `completed` / `failed`), `hitl_required`, `ebook_completed`, and `ebook_failed` over Redis Pub/Sub + Socket.IO, with reconnect snapshot recovery (`join_ebook_room`).
- **1:1 HTML Preview & PDF Parity:** A deterministic normaliser (`normalise_db_ebook`) converts chapter blocks into escaped, content-hashed payloads rendered by Django templates and **WeasyPrint** across **7 layout themes** (`minimalist`, `editorial`, `technical`, `atelier`, `noir`, `academic`, `nordic`) driven by CSS `:root` design tokens and `@page` print rules.

---

## 2. System Architecture

```mermaid
flowchart TB
    Client["Next.js 16 Studio & PDF Viewer<br/>REST + Socket.IO Client"]

    subgraph Web["Process A · Web & Realtime (ASGI)"]
        DRF["Django REST Framework<br/>SupabaseJWTAuthentication (ES256 JWKS)<br/>user__id Tenancy + Prefetch"]
        SIO["Uvicorn + python-socketio<br/>AsyncRedisManager (Room Routing)"]
    end

    subgraph Data["Shared State & Storage"]
        PG[("PostgreSQL<br/>Ebooks · Chapters · Blocks · Themes")]
        VEC[("pgvector<br/>KnowledgeChunk Embeddings<br/>+ Quarantine Flags")]
        CK[("AsyncPostgresSaver<br/>LangGraph Checkpoints")]
        REDIS[("Redis<br/>Celery Broker + Socket.IO Pub/Sub")]
    end

    subgraph Worker["Process B · Async AI Worker"]
        CELERY["Celery Worker<br/>EbookTask (backoff retries = 3)"]
        GRAPH["LangGraph Pipeline<br/>Guardrails · RAG · HITL · Themes · Chapters"]
        WSIO["worker_sio (RedisManager, write_only=True)"]
        WEASY["normalise_db_ebook + WeasyPrint<br/>7 HTML/CSS Token Templates -> A4 PDF"]
    end

    Client -->|"Bearer JWT (HTTP)"| DRF
    Client <-->|"room_<ebook_id>"| SIO
    DRF --> PG
    DRF -->|"transaction.on_commit()"| REDIS
    REDIS -->|"Task Queue"| CELERY
    CELERY --> GRAPH
    GRAPH <--> CK
    GRAPH <--> VEC
    GRAPH --> PG
    CELERY -->|"Pub/Sub Emit"| WSIO
    WSIO --> REDIS
    REDIS --> SIO
    DRF -->|"Preview HTML / Download PDF"| WEASY
```

---

## 3. LangGraph AI Pipeline & Guardrails

```mermaid
flowchart TD
    Start(["START"]) --> Ctx["context_generate_node<br/>1. check_user_prompt (Regex + Groq PromptGuardVerdict)<br/>2. pgvector CosineDistance top-5 (is_quarantined=False)<br/>3. filter_retrieved_chunks (Regex + Groq ChunkAuditVerdict)"]
    Ctx -->|"stage == blocked"| EndNode(["END (Ebook -> FAILED, emit ebook_failed)"])
    Ctx -->|"stage == context_ready"| Out["outline_generate_node<br/>OutlineSchema (3–15 chapters) + bulk_create EbookChapter"]
    Out --> HITL{{"human_feedback_node<br/>LangGraph interrupt() -> PAUSED"}}
    HITL -->|"revise (cap: 2)"| Out
    HITL -->|"approve"| Theme["generate_theme (theme_generate_node)<br/>ThemeGenerationOutput (3 options, enforce_single_prior)"]
    Theme --> Chap["chapter_node<br/>Loop per chapter -> ChapterDraftSchema (8 block types)<br/>Emit chapter_status (generating / completed / failed)"]
    Chap -->|"next_chapter"| Chap
    Chap -->|"completed / max retries (3)"| EndNode2(["END (Ebook -> COMPLETED, emit ebook_completed)"])
```

### Guardrail Details (`backend/ai/guardrails/chapter_output.py`)
1. **Direct Prompt Guard (`check_user_prompt`):** Screens user prompts via deterministic injection regexes + structured Groq judge (`PromptGuardVerdict`, blocking when `is_malicious and risk_score >= 0.85`). When blocked, `conditional_router_after_context` halts the graph immediately before outline or chapter generation.
2. **Indirect RAG Injection Guard (`filter_retrieved_chunks`):** Runs regex pre-filtering across retrieved `KnowledgeChunk` rows—clean chunks incur **0 LLM calls (`used_llm=0`)**. Regex-flagged chunks are audited by `chunk_judge` (`ChunkAuditVerdict`) and soft-quarantined (`is_quarantined=True`, `quarantine_reason`) in PostgreSQL so they are excluded from future retrievals without losing audit history.

---

## 4. Backend API & Auth Surface

- **Authentication (`apps/flivix_auth/authentication.py`):** `SupabaseJWTAuthentication` verifies `ES256` Bearer tokens against Supabase JWKS (cached via module-level `PyJWKClient`), atomically upserting `User` + `Profile` with `IntegrityError` race-condition handling.
- **Knowledge & Voice (`apps/knowledge/`):**
  - `GET / POST /api/knowledge/` — List user sources or ingest raw text / PDF / DOCX into chunked `pgvector` embeddings and sync writing voice (`DigitalPersona`).
  - `DELETE /api/knowledge/<pk>/` — Owner-scoped source deletion.
  - `GET / PUT / DELETE /api/knowledge/persona/` — Read/update the user's writing voice profile.
- **Ebooks, Themes & Export (`apps/ebooks/`):**
  - `GET / POST /api/ebooks/` — List owner's books (`user__id=request.user.id`) or queue a new book (`202 Accepted`).
  - `GET /api/ebooks/<ebookId>/` — Prefetched book detail with chapters, blocks, and themes.
  - `POST /api/ebooks/<ebookId>/outline_approval/` — Resume paused LangGraph HITL thread (`approve` or `revise`).
  - `GET /api/ebooks/<ebookId>/themes/` (`?include_cross_book=true`) & `GET /api/ebooks/<ebookId>/themes/<themeId>/` — List/inspect themes with `rationale`, `template_key`, `is_prior`, `is_ai_suggested`, and `tokens`.
  - `GET /api/ebooks/<ebookId>/preview/?theme_id=...&template_key=...` — Live HTML preview.
  - `GET /api/ebooks/<ebookId>/download/?theme_id=...&template_key=...` — WeasyPrint A4 PDF download.

---

## 5. Tech Stack

- **Backend & Async:** Python, Django, Django REST Framework, Celery, Redis, `python-socketio` (`AsyncRedisManager`), Uvicorn
- **AI & Data:** LangGraph, LangChain, `AsyncPostgresSaver`, Google Gemini (`gemini-3.5-flash-lite`), Groq (`openai/gpt-oss-20b` guardrail judges), Pydantic v2, PostgreSQL, `pgvector`
- **Document Rendering:** `normalise_db_ebook` (SHA-256 content-hashed blocks), Django HTML templates (7 themes), WeasyPrint
- **Frontend:** Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS, `socket.io-client`, Supabase Auth

---

## 6. Roadmap (Planned Next)

- **Offline & CI Eval Harness:** Labeled golden dataset evaluating guardrail Precision, Recall, False-Positive Rate, p95 latency, plus RAG faithfulness / groundedness scoring for drafted chapters.
