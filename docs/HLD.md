# High-Level Design (HLD) — NeyTraAcademy

## 1. Architecture Overview

NeyTraAcademy is a monolithic, modular full-stack **Next.js App Router** application serving both SSR/RSC web pages and versioned REST APIs (`/api/v1/*`) on the **Node.js runtime**.

```mermaid
flowchart TB
    Browser["Browser Client<br/>(React 19, Lenis, Motion, localStorage Bookmarks)"]
    Edge["Next.js App Router<br/>(Middleware / Security Headers / Request ID)"]
    Pages["Server Components<br/>(Direct service calls — no HTTP self-fetch)"]
    API["Route Handlers (/api/v1/*)<br/>(runtime = 'nodejs')"]
    Modules["Domain Modules<br/>(category, topic, question, test, attempt, discussion, search, article)"]
    Cache["Redis Cache Service<br/>(ioredis, Cache-Aside, Namespace Versioning)"]
    RateLimit["Rate Limiter<br/>(Redis-backed w/ in-memory fallback)"]
    DB["MongoDB (Mongoose 8/9)<br/>(Pooled Connection Manager)"]
    Logger["Pino Structured Logger"]

    Browser -->|HTML / RSC| Edge
    Browser -->|JSON REST| Edge
    Edge --> Pages
    Edge --> API
    Pages --> Modules
    API --> RateLimit
    API --> Modules
    Modules -->|Read-Through / Invalidate| Cache
    Modules -->|Queries / Atomic Writes| DB
    Modules --> Logger
    Cache -.->|Graceful Fallback on Error| DB
```

---

## 2. Layer Responsibilities

| Layer | Responsibility |
|---|---|
| **App Route Handlers** (`src/app/api/v1/**/route.ts`) | Thin HTTP adapters: bind Node.js runtime, invoke controller, pass `NextRequest` and route params. |
| **Controllers** (`backend/modules/*/controller.ts`) | Parse params/query/body, enforce same-origin & rate limits, read/issue session cookies, call service, format standardized JSON envelope with status codes and `x-request-id`. |
| **Validation** (`backend/modules/*/validation.ts`) | Zod schemas for params, query strings, request payloads, and ObjectId checks. |
| **Services** (`backend/modules/*/service.ts`) | Core business logic, Redis cache-aside orchestration, cache invalidation, anti-leakage mapping, grading/expiry rules. |
| **Repositories** (`backend/modules/*/repository.ts`) | Pure Mongoose database access: `.lean()` reads, projections, deterministic sorts, pagination, atomic `findOneAndUpdate`, `bulkWrite`. |
| **Mappers** (`backend/modules/*/mapper.ts`) | Explicit DTO transformations guaranteeing internal fields (e.g., `correctOptionId`, `explanation`, `gradingSnapshot`) are never leaked. |
| **Models** (`backend/modules/*/model.ts`) | Mongoose schemas, schema-level invariants, compound/text/unique indexes, hot-reload-safe model exports. |

---

## 3. Request Lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Route Handler
    participant Ctrl as Controller
    participant RL as Rate Limiter
    participant V as Zod Validation
    participant Svc as Domain Service
    participant Rd as Redis Cache
    participant Repo as Repository
    participant M as MongoDB

    C->>R: GET /api/v1/questions?topicId=...&page=1&limit=5
    R->>Ctrl: listQuestions(req)
    Ctrl->>RL: checkLimit(ip, routeKey)
    Ctrl->>V: parse(searchParams)
    V-->>Ctrl: validated DTO (or 400 VALIDATION_ERROR)
    Ctrl->>Svc: getQuestionsByTopic(dto)
    Svc->>Rd: getOrSet(versionedKey, ttl)
    alt Cache Hit
        Rd-->>Svc: cached DTO payload
    else Cache Miss / Redis Degraded
        Svc->>Repo: findPaginated(topicId, page, limit)
        Repo->>M: find().sort().skip().limit().select().lean()
        M-->>Repo: raw lean docs
        Repo-->>Svc: docs + total
        Svc->>Svc: mapToPublicQuestionDTO()
        Svc-->>Rd: set(versionedKey, payload, ttl) (best-effort)
    end
    Svc-->>Ctrl: paginated DTO
    Ctrl-->>C: 200 OK { success, message, data, meta } + x-request-id
```

---

## 4. Security & Ownership Architecture

- **Anonymous Session Identity**: HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookie (`prepbix_sid`) containing `{ id, sig }`. Verified using `crypto.timingSafeEqual`.
- **Attempt Ownership**: Every `GET/PATCH/POST` on `/api/v1/attempts/:id*` requires a valid session cookie whose `id` strictly equals `attempt.anonymousSessionId`.
- **Same-Origin CSRF Protection**: All state-changing API requests (`POST`, `PATCH`, `DELETE`) verify `Origin` / `Referer` against the configured app origin / request host.
- **Public vs Private Data**: Public question endpoints and Redis caches **never** store or return answers, explanations, or attempt snapshots.

---

## 5. Graceful Degradation Strategy

- If **Redis** is down or times out:
  - Cache operations catch errors, log structured warnings, and fall through cleanly to MongoDB.
  - Rate limiter falls back to a bounded in-memory sliding window per instance.
  - `GET /api/v1/health` returns HTTP `200` (or `503` if MongoDB is down) with `{ status: "degraded", services: { mongodb: { status: "up" }, redis: { status: "down" } } }`.
- If **MongoDB** is unreachable:
  - `GET /api/v1/health` returns HTTP `503` with `status: "unhealthy"`.
  - Requests return sanitized `503 SERVICE_UNAVAILABLE` errors without exposing connection strings.
