# Flivix

Stateful, human-in-the-loop AI publishing engine engineered to convert creator knowledge bases into deterministic, designed PDF publications.

Repository: https://github.com/pragyann007/flivix

## What Flivix Is

Flivix is an asynchronous, event-driven AI publishing platform for educational and informational content creators. It ingests existing documents, notes, and raw ideas, builds a persistent digital persona capturing voice and domain framing, executes a checkpointed LangGraph workflow with human-in-the-loop approval gates, and renders editorial layouts into PDFs via HTML, CSS, SVG, and Playwright.

## Why Build It Now

Most AI writing tools optimize for single-pass text generation rather than publication architecture, grounding, or layout control. Outputs still read like generic drafts and require manual rebuilding in layout tools before shipping.

Creator monetization metrics vary significantly by niche, audience size, trust, pricing tier, and distribution channel, so public documentation treats market sizing and conversion assumptions as cohort-specific inputs rather than fixed claims.

## Product Scope

- **Knowledge Ingestion**: Extracts and indexes PDF, DOCX, TXT, and direct text inputs into reusable project knowledge stores and `pgvector` embeddings.
- **Digital Persona**: Persists writing style, tone, vocabulary, formatting preferences, and audience level across generations.
- **Agentic Ebook Pipeline**: Coordinates specialized stages (`Idea Architect`, `Editorial Planner`, `Editorial Guardian`, `Research`, `Writing`, `Art Direction`, `Design`, `Quality Review`) with schema-validated outputs.
- **Human-in-the-Loop Gates**: Pauses execution at approval checkpoints while preserving full graph state in PostgreSQL.
- **Visual Studio & PDF Publishing**: Combines predefined themes, CSS variables, SVG diagrams, HTML/CSS templates, and Playwright rendering into versioned PDFs stored in S3-compatible object storage.

## System Architecture & Engineering Design

### Overview

Flivix treats AI publication generation as a distributed, stateful workflow rather than a synchronous HTTP request. Request ingestion, durable agent checkpoints, background execution, and real-time bidirectional delivery are separated across isolated OS processes bridged by PostgreSQL, Celery, Redis Pub/Sub, and Socket.IO.

### End-to-End System Architecture

```text
Next.js Client (REST API + Socket.IO: join_ebook_room, hitl_response)
  |
  +--------------------------------------+
  |                                      |
  v                                      v
Django + DRF (Validation, 202 Accepted)  Uvicorn ASGI / Process A
  |                                      (python-socketio + AsyncRedisManager)
  | transaction.on_commit()              ^
  v                                      | Pub/Sub (room_{ebook_id})
Redis Broker (Celery Queues)             |
  |                                      |
  v                                      |
Celery Workers / Process B               |
  | (RedisManager(write_only=True)) -----+
  |
  +--> PostgreSQL (Ebook rows, pgvector embeddings, LangGraph checkpoints)
  +--> LangGraph (Idea -> Research -> Draft -> HITL interrupt() -> Quality)
  +--> HTML / CSS / SVG + Playwright -> S3-Compatible Object Storage (PDF)
```

### Architectural Evolution & Trade-Offs

1. **Decoupling Agent Execution into Celery (Process B)**
   - **Bottleneck**: Multi-stage graphs (document parsing, `pgvector` retrieval, outlining, drafting, and HITL pauses) run for minutes. Executing them inside Django views or ASGI handlers causes HTTP timeouts and exhausts worker concurrency.
   - **Solution**: Django REST validates payloads, persists initial records, commits inside a database transaction, and returns `202 Accepted`. Celery workers execute the graph out-of-band with independent retries and queue isolation.

2. **Redis Pub/Sub Across Process Boundaries**
   - **Memory Isolation Problem**: Active WebSocket connections live strictly inside the memory space of Process A (Uvicorn ASGI). Process B (Celery) runs in a separate OS process with no direct handle to connected client sockets.
   - **Bridge**: Redis Pub/Sub carries low-latency progress events from workers to ASGI subscribers without coupling process lifetimes or requiring shared RAM.

3. **`python-socketio` With `AsyncRedisManager` and `write_only=True`**
   - **Why Not Custom `redis.pubsub()` Loops**: Hand-rolled `pubsub.listen()` loops inside an ASGI server risk starving the event loop or leaking background task lifecycles.
   - **`AsyncRedisManager` (Process A)**: Owns subscriber connections, room routing, and cross-node fan-out natively when scaling multiple Uvicorn instances behind a load balancer.
   - **`RedisManager(write_only=True)` (Process B)**: In Redis, a client in `SUBSCRIBE` mode cannot run general commands. Write-only publishers keep Celery workers lightweight without opening idle subscription listeners.

4. **Client-Driven Room Joins (`join_ebook_room`) Over API-Coupled Socket IDs**
   - **Flaw with `socket_id` in HTTP POST**: Binding a single `socket_id` during job creation breaks across multiple tabs, page refreshes, and reconnects that assign a new session ID.
   - **Deterministic Room Protocol**:
     1. REST returns the canonical `ebook_id`.
     2. Each client tab emits `join_ebook_room` with `{ ebook_id }` on mount or reconnect.
     3. The server joins the socket to `room_{ebook_id}` and returns a PostgreSQL state snapshot (`room_joined`) so all tabs converge immediately.

### Reliability & Production Safeguards

- **Transactional Task Dispatch (`transaction.on_commit`)**: Celery tasks are enqueued inside `transaction.on_commit()` so workers never consume uncommitted `Ebook` rows or stale foreign keys.
- **Stateful HITL Pause & Resume**: Nodes call `interrupt()` against a PostgreSQL checkpointer keyed by `thread_id = ebook_{id}`. User decisions arriving via `hitl_response` trigger a lightweight Celery task that resumes from the checkpoint with `Command(resume=decision)`.
- **Circular-Import Isolation**: The write-only Redis emitter lives in `backend/sockets/emitter.py`, keeping Celery tasks, domain services, and ASGI socket handlers decoupled.

## Technology Stack

- **Frontend**: Next.js, TypeScript, Tailwind CSS, shadcn/ui, Zustand
- **API & Realtime**: Django, Django REST Framework, Uvicorn ASGI, `python-socketio`
- **Orchestration & Queueing**: LangChain, LangGraph, Celery, Redis
- **Persistence & Retrieval**: PostgreSQL, `pgvector`, S3-compatible object storage
- **Publication Rendering**: HTML, CSS, SVG, Playwright

## Repository Structure

```text
flivix/
├── backend/
│   ├── config/
│   │   ├── settings/
│   │   ├── urls.py
│   │   ├── asgi.py
│   │   └── celery.py
│   ├── apps/
│   │   ├── accounts/
│   │   ├── projects/
│   │   ├── knowledge/
│   │   ├── personas/
│   │   ├── ebooks/
│   │   ├── generation/
│   │   └── publishing/
│   ├── sockets/
│   │   └── emitter.py
│   ├── ai/
│   │   ├── graphs/
│   │   ├── nodes/
│   │   ├── prompts/
│   │   ├── tools/
│   │   └── schemas/
│   ├── templates/
│   └── manage.py
├── frontend/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── stores/
│   └── styles/
├── docs/
└── README.md
```

## Current Status

- **Implemented**: Asynchronous `202 Accepted` dispatch with `transaction.on_commit()`, Redis Pub/Sub and `python-socketio` room synchronization, isolated `sockets/emitter.py`, and PostgreSQL-checkpointed HITL pause/resume (`interrupt()` / `Command(resume=...)`).
- **In Progress**: Multi-theme CSS token presets, Playwright PDF export hardening, retrieval evaluation harnesses, and source-grounded citation checks.
