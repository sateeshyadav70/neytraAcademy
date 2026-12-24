# Low-Level Design (LLD) — NeyTraAcademy

## 1. Directory Structure

```text
indiabix-clone/
├── docs/
│   ├── REQUIREMENTS.md
│   ├── HLD.md
│   ├── LLD.md
│   ├── DATABASE.md
│   ├── API.md
│   ├── REDIS.md
│   └── IMPLEMENTATION_STATUS.md
├── frontend/
│   ├── components/        # Layout, navigation, practice, tests, results and article UI
│   ├── hooks/             # Bookmarks, answer saves and viewport observers
│   ├── lib/api/           # Browser requests and page data helpers
│   └── styles/globals.css # Tailwind and site styles
├── backend/
│   ├── config/env.ts      # Environment validation
│   ├── lib/               # MongoDB, Redis, security, validation, logging and responses
│   ├── modules/           # Domain models, repositories, services and controllers
│   └── scripts/
│       ├── db-indexes.ts
│       └── seed/          # Data, factories, validation, seeding and verification
├── public/                # Static assets
├── src/
│   ├── types/api.ts       # Shared request and response types
│   ├── lib/               # Shared constants, URL and time helpers
│   └── app/
│       ├── api/v1/        # Thin Route Handlers (Node.js runtime)
│       ├── practice/[categorySlug]/[topicSlug]/page.tsx
│       ├── topics/[id]/page.tsx  # Legacy links and question location
│       ├── online-test/page.tsx
│       ├── online-test/[testSlug]/page.tsx
│       ├── attempt/[attemptId]/page.tsx
│       ├── result/[attemptId]/page.tsx
│       ├── articles/page.tsx
│       ├── articles/[slug]/page.tsx
│       ├── search/page.tsx
│       ├── bookmarks/page.tsx
│       ├── layout.tsx
│       └── page.tsx
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docker-compose.yml
├── .env.example
├── next.config.ts
├── tsconfig.json
├── vitest.config.ts
└── playwright.config.ts
```

---

## 2. Standard Module Anatomy

Every domain module in `backend/modules/<name>/` implements:
- `types.ts`: Domain interfaces, DTOs, and query filter types.
- `model.ts`: Mongoose schema, validators, indexes, and hot-reload-safe model registration.
- `validation.ts`: Zod schemas for HTTP inputs.
- `mapper.ts`: Pure mapping functions from lean MongoDB documents to public/private DTOs.
- `repository.ts`: Mongoose query methods (no HTTP, no Redis).
- `service.ts`: Business rules, Redis caching/invalidation, cross-module orchestration.
- `controller.ts`: Next.js Route Handler HTTP adapters.

---

## 3. Online Test State Machine & Concurrency Control

```mermaid
stateDiagram-v2
    [*] --> in_progress: POST /tests/:slug/start
    in_progress --> in_progress: PATCH /attempts/:id/answers (now < expiresAt)
    in_progress --> submitted: POST /attempts/:id/submit (atomic CAS)
    in_progress --> expired: Server detects now >= expiresAt (atomic CAS)
    submitted --> submitted: Repeated POST /submit (idempotent return)
    expired --> expired: Repeated GET/POST (consistent finalized result)
```

### Atomic Finalization Query
```ts
TestAttemptModel.findOneAndUpdate(
  {
    _id: attemptId,
    anonymousSessionId: sessionId,
    status: "in_progress",
    selectedAnswers: params.selectedAnswers,
  },
  {
    $set: {
      status: targetStatus, // "submitted" or "expired"
      submittedAt: effectiveSubmittedAt,
      correctCount,
      incorrectCount,
      unansweredCount,
      score,
      percentage,
      timeTakenSeconds,
    },
  },
  { new: true }
);
```
If the atomic update returns `null`, the service reads the latest attempt and returns a finalized result or retries scoring against the current answers.

### Grading Score Formula
- `rawScore = (correctCount * marksPerQuestion) - (incorrectCount * negativeMarking)`
- `score = Math.round(rawScore * 100) / 100`
- `percentage = totalMarks > 0 ? Math.max(0, Math.round((score / totalMarks) * 10000) / 100) : 0`

---

## 4. Error Handling Design

Custom `AppError` subclasses map deterministically to HTTP status codes and machine-readable error codes:

| Class | Code | HTTP | Usage |
|---|---|---|---|
| `ValidationError` | `VALIDATION_ERROR` | 400 | Zod schema failure, invalid ObjectId |
| `BadRequestError` | `BAD_REQUEST` | 400 | Invalid option membership, business rule failure |
| `UnauthorizedError` | `UNAUTHORIZED` | 401 | Missing/invalid session cookie |
| `ForbiddenError` | `FORBIDDEN` | 403 | Attempt ownership mismatch, cross-origin write blocked |
| `NotFoundError` | `NOT_FOUND` | 404 | Missing category/topic/question/test/attempt/article |
| `ConflictError` | `CONFLICT` | 409 | Attempt already finalized or expired for answer edits |
| `RateLimitError` | `RATE_LIMIT_EXCEEDED` | 429 | Request quota exceeded |
| `ServiceUnavailableError` | `SERVICE_UNAVAILABLE` | 503 | MongoDB unavailable |

In `production`, unexpected errors return `{ success: false, message: "An unexpected error occurred", error: { code: "INTERNAL_ERROR" } }` while logging full context (including `requestId`) server-side via Pino.

---

## 5. Database Seeding Workflow

```mermaid
flowchart LR
    A["Build Original Dataset<br/>(static data + deterministic factories)"] --> B["Pre-Insert Validator<br/>(schema, unique keys, option invariants, refs)"]
    B -->|Invalid| X["Exit Code 1<br/>(no writes executed)"]
    B -->|Valid| C["Connect MongoDB"]
    C --> D["BulkWrite Upsert by Natural Key<br/>(Category, Topic, Question, Test, Article, Discussion)"]
    D --> E["Invalidate Redis Namespace Versions"]
    E --> F["Post-Insert Verification<br/>(counts, zero orphans, sample answer checks)"]
    F --> G["Safe Mongoose & Redis Disconnect"]
```

---

## 6. Performance Considerations

- **Server Components** call `*.service.ts` directly (zero localhost HTTP round-trips).
- **Lean queries + explicit projections** minimize Mongoose hydration overhead.
- **Deterministic keyset/offset sorting** prevents duplicate or skipped items across pages.
- **Lenis + Motion + IntersectionObserver** use GPU-composited properties (`transform`, `opacity`) and `viewport={{ once: true }}` to preserve smooth 60fps rendering.
- **Browser Priority Hints**: `fetchPriority="high"` applied to the primary hero visual/above-the-fold priority media so LCP is prioritized.
- **Pagination caps**: Default `5` questions/page, max `50` items/page for any list endpoint.
