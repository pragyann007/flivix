
# FLIVIX

### Your knowledge deserves more than a social media post.

**A stateful, human-in-the-loop editorial engine that turns a creator's
existing knowledge into designed, source-aware digital publications.**

[Live Studio](https://flivix.vercel.app/) · [Source
Code](https://github.com/pragyann007/flivix)



![Publication
format](https://img.shields.io/badge/OUTPUT-10%E2%80%9340%20PAGE%20PUBLICATIONS-93000B?style=for-the-badge)
![Editorial
workflow](https://img.shields.io/badge/EDITORIAL%20STAGES-08-00497F?style=for-the-badge)
![Human
review](https://img.shields.io/badge/HUMAN%20APPROVAL%20GATES-03-904D00?style=for-the-badge)
![Architecture](https://img.shields.io/badge/WORKFLOW-STATEFUL%20%26%20ASYNC-1B1C19?style=for-the-badge)
:::

------------------------------------------------------------------------

## 01 · The product

Flivix is an AI-powered editorial publishing studio for educators,
independent creators, and subject-matter experts.

A creator's best material is often scattered across YouTube scripts,
lecture notes, PDFs, essays, and rough drafts. Flivix brings those
sources into a reusable knowledge workspace, establishes a persistent
**Digital Persona**, and coordinates a specialized editorial workflow to
produce a structured, visually composed publication.

The output is not simply a long AI response. It is a publication with an
editorial angle, a chapter plan, source-grounded content, a coherent
visual system, human-approved revisions, and a deterministic PDF
rendering path.

> **Input:** creator knowledge + editorial intent + persona\
> **Process:** retrieval + specialized agents + human decisions +
> deterministic composition\
> **Output:** a designed, 10--40 page digital publication

**Explore the product:** [flivix.vercel.app](https://flivix.vercel.app/)

## 02 · Why Flivix exists

Social platforms are excellent distribution channels, but they are poor
long-term containers for expertise. Useful explanations become
fragmented across posts, videos, and feeds. Turning that material into a
coherent paid guide or educational resource normally requires
significant editorial and design work.

Generic AI writing tools solve only one part of this problem: drafting
text. A publishable resource also needs:

-   **Continuity:** reuse knowledge and creator identity across
    editions.
-   **Grounding:** retrieve from the creator's own source material
    instead of relying only on a prompt.
-   **Editorial control:** approve the angle, inspect the content, and
    review the final design.
-   **Publication structure:** organize chapters and visual elements
    into a readable artifact.
-   **Rendering reliability:** produce a repeatable PDF from controlled
    HTML, CSS, and SVG rather than treating a chat response as a
    finished document.

Flivix is designed around that complete publishing lifecycle.

## 03 · Product workflow at a glance

``` mermaid
flowchart LR
    A["Creator material<br/>PDF · DOCX · TXT · Notes"] --> B["Knowledge ingestion<br/>Extract · Chunk · Embed"]
    B --> C[("Project knowledge<br/>PostgreSQL + pgvector")]
    D["Creator preferences"] --> E["Digital Persona"]
    C --> F["Editorial workflow"]
    E --> F
    F --> G["Human-approved<br/>publication plan"]
    G --> H["Grounded research<br/>& chapter drafting"]
    H --> I["Human-reviewed<br/>content"]
    I --> J["Art direction<br/>& layout composition"]
    J --> K["Design Studio"]
    K --> L["HTML · CSS · SVG"]
    L --> M["Playwright PDF render"]
    M --> N[("S3-compatible<br/>object storage")]
```

### The five creator-facing phases

  -----------------------------------------------------------------------
  Phase                   What happens            Result
  ----------------------- ----------------------- -----------------------
  01 --- Knowledge        Upload or paste source  Reusable project
                          material                knowledge

  02 --- Persona          Establish voice, tone,  Persistent creator
                          audience, and           profile
                          formatting preferences  

  03 --- Pipeline         Run the eight editorial Structured publication
                          stages and review       content
                          checkpoints             

  04 --- Studio           Preview and adjust      Approved publication
                          visual themes and       design
                          design tokens           

  05 --- Export           Render the composed     PDF publication
                          document                
  -----------------------------------------------------------------------

## 04 · The eight-stage editorial engine

Flivix models publication creation as a sequence of specialized
responsibilities rather than one oversized generation prompt.

``` mermaid
flowchart TD
    S(["Publication request"]) --> A["01 · Idea Architect<br/>Angle, title, positioning"]
    A --> B["02 · Editorial Planner<br/>Scope, audience, chapter outline"]
    B --> C["03 · Editorial Guardian<br/>Boundaries, quality criteria, persona rules"]
    C --> H1{{"HUMAN GATE 01<br/>Approve idea & outline"}}
    H1 --> D["04 · Research Agent<br/>Knowledge retrieval & supporting material"]
    D --> E["05 · Writing Agent<br/>Structured chapter drafting"]
    E --> H2{{"HUMAN GATE 02<br/>Review, revise & give feedback"}}
    H2 --> F["06 · Art Direction Agent<br/>Visual identity & design tokens"]
    F --> G["07 · Design Agent<br/>Layouts, cards, diagrams & timelines"]
    G --> Q["08 · Quality Agent<br/>Content and layout audit"]
    Q --> H3{{"HUMAN GATE 03<br/>Approve final design & proof"}}
    H3 --> P(["Publication ready for export"])
```

  ------------------------------------------------------------------------
                     \# Specialist       Responsibility   Human control
  --------------------- ---------------- ---------------- ----------------
                     01 Idea Architect   Converts a rough ---
                                         concept into a   
                                         focused          
                                         editorial angle, 
                                         title, and       
                                         positioning      

                     02 Editorial        Defines scope,   ---
                        Planner          target reader,   
                                         and chapter      
                                         structure        

                     03 Editorial        Establishes      **Gate 1
                        Guardian         content          follows**
                                         boundaries and   
                                         applies persona  
                                         and quality      
                                         constraints      

                     04 Research Agent   Retrieves        ---
                                         relevant         
                                         material from    
                                         the knowledge    
                                         workspace        

                     05 Writing Agent    Drafts           **Gate 2
                                         structured       follows**
                                         chapters in the  
                                         creator's        
                                         established      
                                         voice            

                     06 Art Direction    Defines          ---
                        Agent            typography,      
                                         visual identity, 
                                         and theme tokens 

                     07 Design Agent     Composes         ---
                                         layouts, SVG     
                                         diagrams,        
                                         comparison       
                                         cards, and       
                                         timelines        

                     08 Quality Agent    Checks content   **Gate 3
                                         consistency,     follows**
                                         traceability,    
                                         and layout       
                                         completeness     
  ------------------------------------------------------------------------

### Why three human approval gates?

The gates are editorial control points, not decorative progress
indicators.

1.  **Direction approval:** prevent the system from writing an entire
    publication around the wrong premise or scope.
2.  **Content approval:** let the creator correct factual framing,
    voice, omissions, and chapter-level direction before visual
    composition.
3.  **Final proof approval:** give the creator control over the
    publication's visual presentation before export.

A human decision can pause the workflow without discarding the graph's
persisted execution state.

## 05 · System architecture

Flivix treats publication generation as a distributed, stateful
workload---not as a long-running HTTP request.

The API layer accepts and records work. Celery executes the editorial
graph outside the request-response lifecycle. PostgreSQL stores
application and workflow state. Redis carries task messages and
cross-process realtime events. The ASGI process owns live Socket.IO
connections and delivers events to connected clients.

``` mermaid
flowchart TB
    U["Next.js client<br/>REST + Socket.IO"]

    subgraph WEB["Process A · Web / realtime"]
        API["Django REST Framework<br/>Validation · persistence · 202 Accepted"]
        ASGI["Uvicorn ASGI<br/>python-socketio"]
        RM["AsyncRedisManager<br/>Subscriber · room routing"]
    end

    subgraph INFRA["Shared infrastructure"]
        DB[("PostgreSQL<br/>Application records")]
        VEC[("pgvector<br/>Knowledge embeddings")]
        CK[("PostgreSQL checkpointer<br/>LangGraph state")]
        REDIS[("Redis<br/>Celery broker + Pub/Sub")]
    end

    subgraph WORKER["Process B · Background execution"]
        CELERY["Celery worker"]
        GRAPH["LangGraph workflow<br/>8 editorial stages"]
        EMIT["RedisManager<br/>write_only=True"]
        RENDER["HTML · CSS · SVG<br/>Playwright renderer"]
    end

    OBJ[("S3-compatible<br/>PDF object storage")]

    U -->|"HTTP request"| API
    U <-->|"WebSocket events"| ASGI
    API --> DB
    API -->|"transaction.on_commit()"| REDIS
    REDIS -->|"Task delivery"| CELERY
    CELERY --> GRAPH
    GRAPH <--> CK
    GRAPH <--> DB
    GRAPH <--> VEC
    GRAPH --> EMIT
    EMIT -->|"Publish events"| REDIS
    REDIS -->|"Subscribe"| RM
    RM --> ASGI
    GRAPH --> RENDER
    RENDER --> OBJ
    ASGI -->|"State snapshot / progress"| U
```

### Process responsibilities

  -----------------------------------------------------------------------
  Boundary                Owns                    Deliberately does not
                                                  own
  ----------------------- ----------------------- -----------------------
  Next.js client          User interaction,       Durable workflow
                          publication workspace,  execution
                          room join and HITL      
                          responses               

  Django / DRF            Request validation,     Multi-minute agent
                          application records,    execution
                          task dispatch           

  Uvicorn / Socket.IO     WebSocket sessions,     Direct access to Celery
                          room membership, event  worker memory
                          delivery                

  Celery workers          Background jobs and     Browser socket
                          graph execution         connections

  Redis                   Task broker and Pub/Sub Canonical publication
                          transport               state

  PostgreSQL              Application records,    Live socket sessions
                          vector data, durable    
                          graph checkpoints       

  Renderer                Deterministic document  Editorial
                          composition and PDF     decision-making
                          generation              

  Object storage          Generated publication   Workflow orchestration
                          artifacts               
  -----------------------------------------------------------------------

## 06 · Important engineering decisions

### 6.1 Move long-running work out of HTTP

**Problem:** document extraction, vector retrieval, multi-agent
generation, and approval pauses can take far longer than a normal API
request. Running them inside a Django view ties up web workers and makes
request timeouts likely.

**Decision:** the API validates the request, persists the initial
publication record, and schedules background execution. The client
receives `202 Accepted` while a Celery worker performs the workflow.

``` mermaid
sequenceDiagram
    autonumber
    participant C as Next.js Client
    participant A as Django API
    participant P as PostgreSQL
    participant R as Redis Broker
    participant W as Celery Worker

    C->>A: POST /publication request
    A->>P: Create publication record
    A->>P: Commit transaction
    A->>R: Enqueue task via on_commit
    A-->>C: 202 Accepted + publication_id
    R->>W: Deliver task
    W->>P: Load publication
    W->>W: Execute LangGraph workflow
```

The exact endpoint path and response schema should be taken from the API
implementation; the sequence above documents the architectural contract
rather than prescribing a route.

### 6.2 Use Redis to bridge process memory boundaries

A Celery worker cannot directly emit to a browser socket owned by a
separate Uvicorn process. The processes do not share their in-memory
Socket.IO sessions.

Flivix uses Redis Pub/Sub as the transport boundary:

-   **Process A:** `AsyncRedisManager` subscribes and routes events to
    Socket.IO rooms.
-   **Process B:** `RedisManager(write_only=True)` publishes events
    without maintaining a subscriber loop.
-   **Redis:** transports events between the isolated processes.

This avoids coupling the worker lifecycle to browser connections and
supports room-based fan-out.

### 6.3 Use deterministic publication rooms, not a stored socket ID

A socket ID is a transient connection identifier. It changes when a
client reconnects and differs across browser tabs.

Flivix uses a stable publication identity for room membership:

``` mermaid
sequenceDiagram
    autonumber
    participant C as Browser tab
    participant S as Socket.IO server
    participant DB as PostgreSQL
    participant W as Celery worker
    participant R as Redis Pub/Sub

    C->>S: join_ebook_room(ebook_id)
    S->>S: Join room_{ebook_id}
    S->>DB: Read current publication state
    DB-->>S: Persisted state snapshot
    S-->>C: room_joined(snapshot)

    W->>R: Publish progress(ebook_id, event)
    R-->>S: Deliver event
    S-->>C: Emit to room_{ebook_id}
```

**Protocol:**

1.  The REST response provides the canonical publication ID.
2.  Each browser tab joins `room_{ebook_id}` on mount and reconnect.
3.  The server adds the socket to that room.
4.  The server sends a persisted state snapshot so a newly connected tab
    can catch up.
5.  Subsequent worker events are broadcast to the same room.

This makes the publication---not an individual browser connection---the
synchronization boundary.

### 6.4 Persist HITL interruptions and resume explicitly

A human approval gate is a real workflow interruption. It should survive
a worker lifecycle change, browser refresh, or delayed user decision.

LangGraph's `interrupt()` pauses graph execution. A PostgreSQL-backed
checkpointer stores the graph state using a stable thread identity. Once
the user submits a decision, a resume task continues the graph with
`Command(resume=decision)`.

``` mermaid
stateDiagram-v2
    [*] --> Running
    Running --> Checkpointed: interrupt()
    Checkpointed --> AwaitingHuman: Persist state
    AwaitingHuman --> ResumeQueued: hitl_response
    ResumeQueued --> Running: Command(resume=decision)
    Running --> Completed: Final stage succeeds
    Running --> Failed: Unrecoverable error
    Failed --> Running: Retry / recovery policy
    Completed --> [*]
```

The key invariant is that the human decision resumes a persisted
execution thread; it does not create a fresh, unrelated generation.

### 6.5 Keep the event emitter isolated

The write-only Redis emitter lives in `backend/sockets/emitter.py`. This
keeps worker-side event publishing separate from ASGI socket handlers
and reduces circular-import pressure between task modules, domain
services, and realtime code.

## 07 · Knowledge retrieval and creator identity

### Reusable project knowledge

Flivix accepts creator material in PDF, DOCX, TXT, and direct-text form.
The ingestion path extracts content, divides it into chunks, creates
embeddings, and stores them in a project-scoped PostgreSQL/pgvector
knowledge pool.

``` mermaid
flowchart LR
    A["PDF / DOCX / TXT<br/>Pasted notes"] --> B["Text extraction"]
    B --> C["Chunking"]
    C --> D["Embedding generation"]
    D --> E[("PostgreSQL<br/>pgvector index")]
    Q["Editorial question<br/>or chapter context"] --> R["Query embedding"]
    R --> S["Similarity retrieval"]
    E --> S
    S --> T["Relevant source context"]
    T --> U["Research / writing stage"]
```

The knowledge workspace is intended to be reusable across publications,
rather than forcing creators to upload the same source material for
every new edition.

### Digital Persona

The Digital Persona represents the creator's editorial identity. It
captures preferences such as:

-   Voice and tone
-   Vocabulary and cadence
-   Intended audience and assumed knowledge level
-   Formatting and structural preferences
-   Content boundaries and editorial rules

The persona is a persistent input to the workflow. It is not merely a
style prompt generated once and discarded.

## 08 · Deterministic visual composition and PDF publishing

Language models are useful for editorial reasoning. They should not be
responsible for calculating every pixel of a final document.

Flivix separates **content decisions** from **document rendering**:

1.  Editorial stages produce structured content and layout intent.
2.  Validated data is mapped into known document components.
3.  HTML and CSS define the page structure and visual rules.
4.  SVG supplies diagrams and vector-based visual elements.
5.  Playwright renders the composed document to PDF.
6.  The resulting artifact is stored in S3-compatible object storage.

``` mermaid
flowchart TD
    A["Approved publication content"] --> B["Structured layout data"]
    B --> C["Schema validation"]
    C --> D["HTML component templates"]
    D --> E["CSS design tokens"]
    D --> F["SVG diagrams / timelines / cards"]
    E --> G["Browser rendering"]
    F --> G
    G --> H["Playwright PDF export"]
    H --> I["PDF artifact"]
    I --> J[("S3-compatible storage")]
```

### Why deterministic rendering?

-   **Repeatability:** the same structured content and theme rules can
    be rendered consistently.
-   **Separation of concerns:** editorial agents decide what to
    communicate; templates decide how it is laid out.
-   **Theme changes without regeneration:** CSS variables can change the
    visual identity without asking an LLM to rewrite the content.
-   **Inspectable output:** HTML, CSS, and SVG provide a concrete layer
    for layout debugging and quality checks.

The Design Studio exposes curated themes and design tokens so creators
can review typography, colors, and section layouts before exporting.

## 09 · Technology stack

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Web application         Next.js, TypeScript     Creator-facing
                                                  publishing studio

  UI system               Tailwind CSS v4,        Interface components
                          shadcn/ui               and styling

  Client state            Zustand                 Frontend application
                                                  state

  API                     Django, Django REST     Validation and
                          Framework               application operations

  ASGI                    Uvicorn                 Async application
                                                  serving

  Realtime                python-socketio         Bidirectional client
                                                  communication

  Agent orchestration     LangChain, LangGraph    Specialized editorial
                                                  workflow

  Background execution    Celery                  Asynchronous job
                                                  processing

  Message transport       Redis                   Task broker and Pub/Sub

  Relational persistence  PostgreSQL              Application and
                                                  workflow data

  Vector retrieval        pgvector                Similarity search over
                                                  creator knowledge

  Document composition    HTML, CSS, SVG          Structured publication
                                                  layouts

  PDF rendering           Playwright              Headless browser-based
                                                  PDF export

  Artifact storage        S3-compatible object    Generated publication
                          storage                 files
  -----------------------------------------------------------------------

## 10 · Repository map

The repository is organized around a separate frontend and backend:

``` text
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
├── flivix_design_system.md
└── README.md
```

This is a high-level map of the architectural areas; consult the source
tree for the current, exact module inventory.

## 11 · Product experience and publishing economics

Flivix is designed around publication-based purchasing rather than
requiring creators to maintain a subscription for a tool they may use
only occasionally.

  Edition                    Price Included
  --------------------- ---------- -----------------------------
  First publication       **Free** 1 publication, 10--40 pages
  Creator Press Pack      **\$19** 2 publications
  Studio Imprint Pack     **\$49** 6 publications

The live product page is the source of truth for current plan details
and availability: [View publishing plans](https://flivix.vercel.app/).

### Designed for

-   Educators turning lecture material into structured study guides
-   YouTubers and newsletter writers packaging existing expertise
-   Subject-matter experts creating practical field guides
-   Healthcare and dental educators preparing informational resources
-   Cohort educators building reusable learning materials

## 12 · Reliability principles

  ----------------------------------------------------------------------------
  Concern                 Design choice                Intended guarantee
  ----------------------- ---------------------------- -----------------------
  Task starts before DB   Dispatch through             Worker sees committed
  commit                  `transaction.on_commit()`    records

  Long-running generation Celery background execution  HTTP lifecycle is
                                                       independent of graph
                                                       duration

  Worker / web process    Redis Pub/Sub                No shared-memory
  isolation                                            dependency

  Browser refresh         Deterministic room join + DB Client can recover
                          snapshot                     current publication
                                                       state

  Multiple browser tabs   Room keyed by publication ID Tabs receive the same
                                                       publication events

  Human approval pause    LangGraph checkpoint +       Workflow state survives
                          `interrupt()`                the pause

  Human approval resume   `Command(resume=decision)`   Continue the persisted
                                                       graph thread

  Worker-side socket      Isolated write-only emitter  Worker does not own
  coupling                                             browser connections

  PDF layout consistency  HTML/CSS/SVG + Playwright    Rendering is separated
                                                       from LLM output
  ----------------------------------------------------------------------------

These are architectural guarantees and design intentions;
deployment-level guarantees still depend on broker, database, retry,
idempotency, and object-storage configuration.

## 13 · Local development

The repository contains separate `backend/` and `frontend/`
applications. The exact installation commands, environment variable
names, and service configuration should follow the current dependency
manifests and deployment setup.

### Prerequisites

-   Python version compatible with the backend dependency configuration
-   Node.js version compatible with the frontend dependency
    configuration
-   PostgreSQL with the pgvector extension
-   Redis
-   An LLM provider API key configured for the backend
-   S3-compatible object storage credentials for PDF artifact
    persistence
-   Playwright browser dependencies for PDF rendering

### Setup outline

``` bash
# 1. Clone the repository
git clone https://github.com/pragyann007/flivix.git
cd flivix

# 2. Configure and install the backend
cd backend
# Create the backend virtual environment and install dependencies
# using the repository's dependency manifest.
# Configure environment variables using the project's example/configuration.

# 3. Start the Django API
# Run migrations, then start the ASGI application
# using the project's configured settings.

# 4. Start a Celery worker
# Use the Celery application configured in backend/config/celery.py.

# 5. Install and start the frontend
cd ../frontend
# Install dependencies using the repository lockfile.
# Start the Next.js development server.
```

> **Setup note:** This section intentionally avoids inventing
> package-manager commands, environment variable names, credentials, or
> migration steps that are not verified here. Add exact commands once
> the current backend and frontend manifests and deployment
> configuration have been checked.

## 14 · Current implementation status

The architecture and product surface evolve together. Keep this table
synchronized with the codebase when merging changes.

  Area                                                    Status represented in project documentation
  ------------------------------------------------------- ---------------------------------------------
  Asynchronous API dispatch (`202 Accepted`)              Implemented
  Transaction-aware Celery dispatch                       Implemented
  Redis Pub/Sub realtime bridge                           Implemented
  Socket.IO publication rooms and state synchronization   Implemented
  Isolated write-only worker event emitter                Implemented
  PostgreSQL-checkpointed HITL pause/resume               Implemented
  Multi-theme CSS token presets                           In progress
  Playwright PDF export hardening                         In progress
  Retrieval evaluation harness                            In progress
  Source-grounded citation checks                         In progress

Do not interpret a feature's presence in the product concept or
architecture diagram as proof that every production edge case has been
completed.

## 15 · Design philosophy

Flivix's interface follows an editorial print-studio visual language:
archival paper surfaces, carbon-ink borders, press-red actions, ochre
human checkpoints, and blueprint-cobalt technical accents.

  Design role           Token
  --------------------- -----------
  Archival background   `#FBF9F4`
  Carbon ink            `#1B1C19`
  Press red             `#93000B`
  Ochre                 `#904D00`
  Blueprint cobalt      `#00497F`

Typography pairs **Playfair Display** for editorial authority,
**Poppins** for readable interface text, and **Spline Sans Mono** for
technical metadata. Structural frames use sharp corners and crisp
borders rather than soft, floating cards.

The detailed design reference lives in
[`flivix_design_system.md`](./flivix_design_system.md).

## 16 · Roadmap

The following are product/engineering directions, not claims that every
item is already shipped:

-   Strengthen retrieval evaluation and source traceability.
-   Expand publication quality checks across content and layout.
-   Harden PDF rendering for long documents and varied page composition.
-   Expand theme presets and reusable visual components.
-   Improve recovery and observability for long-running generation jobs.
-   Continue refining the creator's review and revision experience.

## 17 · Links

-   **Live application:** https://flivix.vercel.app/
-   **GitHub repository:** https://github.com/pragyann007/flivix
-   **Design system:**
    [flivix_design_system.md](./flivix_design_system.md)

------------------------------------------------------------------------

::: {align="center"}
**FLIVIX · EDITORIAL PRESS STUDIO**

*Your knowledge deserves more than a social media post.*
:::
