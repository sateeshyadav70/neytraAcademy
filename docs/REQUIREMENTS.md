# Requirements Specification — NeyTraAcademy (IndiaBIX Clone)

## 1. Project Overview

**NeyTraAcademy** is an original, production-quality aptitude, reasoning, programming, and placement preparation platform inspired by the navigation, practice experience, and mock-test workflows of IndiaBIX. Built as a full-stack Next.js (App Router) repository with TypeScript (strict mode), MongoDB (Mongoose), and Redis caching.

> All educational questions, explanations, formulas, articles, and branding are **100% original**. No copyrighted questions, assets, or source code are copied from external websites.

---

## 2. Feature Inventory

| Area | Feature | Status / Scope |
|---|---|---|
| **Catalog & Navigation** | Hierarchical Category → Topic browsing | Full |
| | Topic formulas & practice instructions drawer | Full |
| | Responsive navigation header, category directory, breadcrumbs | Full |
| **Question Practice** | Paginated topic questions (`limit` capped) | Full |
| | Multiple question types: `single_choice`, `true_false`, `code_output` | Full |
| | Difficulty levels: `easy`, `medium`, `hard` + tag filtering | Full |
| | Code snippets & structured table data rendering | Full |
| | Server-validated answer checking (`POST /questions/:id/check`) | Full |
| | On-demand explanation reveal (`GET /questions/:id/explanation`) | Full |
| | Strict anti-leakage DTOs (no `correctOptionId` or `explanation` in initial reads) | Full |
| **Discussions** | Question-level discussion threads with nested replies (`parentId`) | Full |
| | Anonymous display name posting with validation, rate limit, safe escaping | Full |
| **Timed Online Tests** | Fixed question tests & random selection rule tests | Full |
| | Server-controlled `startedAt` and `expiresAt` timers | Full |
| | Immutable private grading snapshot per `TestAttempt` | Full |
| | Resume attempt after browser refresh | Full |
| | Save, update, and clear answers (`PATCH /attempts/:id/answers`) | Full |
| | Manual & automatic submission on timeout (idempotent, atomic) | Full |
| | Server-side scoring with optional negative marking | Full |
| | Detailed post-submission result review with explanations | Full |
| **Search** | Global search across questions, topics, tests, and articles | Full |
| | Redis-cached normalized query results with pagination | Full |
| **Preparation Articles** | Interview Questions, GD Topics, Placement Practice Papers, Technical Prep, General Knowledge, Dated Current Affairs | Full |
| | Fictional placement papers explicitly labeled | Full |
| **Client Utilities** | LocalStorage bookmarks page | Full |
| | Smooth scrolling (`Lenis`), reveal animations (`Motion` + `IntersectionObserver`), priority hints (`fetchPriority="high"`) | Full |
| **Observability & Ops** | Health endpoint reporting MongoDB & Redis degraded status | Full |
| | Structured Pino logging with `x-request-id` correlation | Full |
| | Idempotent database seeder (`seed`, `seed:validate`, `seed:verify`, `db:indexes`) | Full |

---

## 3. Functional Requirements

### FR-01: Category & Topic Discovery
- Users can list active categories ordered by `displayOrder` and view a category by `slug`.
- Users can list active topics filtered by category slug or ID, and fetch topic details including formulas and instructions.

### FR-02: Question Practice Workflow
- Backend returns paginated questions for a topic with deterministic ordering (`_id` / `seedKey`).
- Initial list and detail responses **MUST NOT** contain `correctOptionId` or `explanation`.
- Users submit `{ selectedOptionId }` to `POST /api/v1/questions/:id/check` and receive correctness, `correctOptionId`, and `explanation`.
- Users may request explanations directly via `GET /api/v1/questions/:id/explanation` in practice mode.

### FR-03: Online Test Engine
- Starting a test (`POST /api/v1/tests/:slug/start`) creates a `TestAttempt` bound to an HMAC-signed HTTP-only anonymous session cookie.
- Random-rule tests shuffle deterministically or persist the chosen ordered question snapshot in the attempt so refreshes keep identical order.
- Each attempt stores a private immutable `gradingSnapshot` containing `correctOptionId`, `explanation`, `marksPerQuestion`, and `negativeMarking`.
- Answer updates are rejected after `expiresAt` or once submitted.
- Access to an expired `in_progress` attempt triggers server-side atomic finalization using the latest persisted answers.
- Submission (`POST /api/v1/tests/:slug/submit` / `/attempts/:id/submit`) is idempotent and protected against race conditions via atomic `findOneAndUpdate`.

### FR-04: Discussions
- Users can view paginated discussions (with nested replies) for any question.
- Users can post a comment or reply with validated `displayName` and `message` (rate-limited, XSS-safe plain-text rendering).

### FR-05: Articles & Search
- Articles support filtering by `type` and pagination sorted deterministically by `publishedAt` descending.
- Search performs safe escaped/text-indexed lookups across questions, topics, tests, and articles, with bounded pagination.

---

## 4. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Security** | Strict Zod validation, NoSQL injection prevention (sanitized filters, ObjectId validation), HMAC-signed `HttpOnly` `SameSite=Lax` session cookie, same-origin check on cookie-authenticated writes, security headers (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), rate limiting on write/search endpoints, no stack traces or secrets in production responses. |
| **Performance** | Redis cache-aside with namespace versioning (`INCR` instead of `KEYS`/`FLUSHALL`), Mongoose `.lean()` reads with explicit projections, zero N+1 queries, bounded pagination (`max 50`), indexed queries. |
| **Reliability** | Cached Mongoose connection promise with pooling and timeouts. Graceful degradation when Redis is unavailable (public reads fall back to MongoDB and `/api/v1/health` reports `degraded`). |
| **Maintainability** | Modular feature-based architecture (`model`, `types`, `validation`, `mapper`, `repository`, `service`, `controller`). TypeScript `strict: true`. Shared API response envelopes. |
| **Testability** | Unit tests (Vitest), integration tests against isolated MongoDB/Redis databases, Playwright E2E smoke tests. |
| **Data Integrity** | Idempotent seeder with natural keys (`slug`, `seedKey`), pre-insert validation, zero destructive database wipes, verifiable dataset counts and foreign references. |
