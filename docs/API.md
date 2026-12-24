# REST API Contract — NeyTraAcademy (`/api/v1`)

All endpoints run on the Node.js runtime (`export const runtime = "nodejs"`).

## Standard Response Envelopes

### Success Envelope
```json
{
  "success": true,
  "message": "Questions fetched successfully",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 5,
    "total": 100,
    "totalPages": 20
  }
}
```

### Error Envelope
```json
{
  "success": false,
  "message": "Invalid request",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [{ "path": "topicId", "message": "Invalid ObjectId" }]
  }
}
```

Every response includes the `x-request-id` header.

---

## Endpoints

### Categories
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/categories` | List active categories ordered by `displayOrder` |
| `GET` | `/api/v1/categories/:slug` | Fetch single category with topic count and active topics |

### Topics
| Method | Path | Query | Description |
|---|---|---|---|
| `GET` | `/api/v1/topics` | `category=<slug>` (optional) | List active topics (optionally filtered by category slug) |
| `GET` | `/api/v1/topics/:id` | — | Fetch topic by ObjectId including formulas & instructions |

### Questions
| Method | Path | Query / Body | Description |
|---|---|---|---|
| `GET` | `/api/v1/questions` | `topicId` (required), `page=1`, `limit=5` (max 50), `difficulty` (optional) | Paginated public questions (**no `correctOptionId` or `explanation`**) |
| `GET` | `/api/v1/questions/:id` | — | Single public question (**no answer/explanation**) |
| `POST` | `/api/v1/questions/:id/check` | `{ "selectedOptionId": "a" }` | Validates option membership, returns `{ isCorrect, selectedOptionId, correctOptionId, explanation }` |
| `GET` | `/api/v1/questions/:id/explanation` | — | Practice-mode answer and explanation lookup |

### Discussions
| Method | Path | Query / Body | Description |
|---|---|---|---|
| `GET` | `/api/v1/questions/:id/discussions` | `page=1`, `limit=20` | Pages count approved root comments. Each includes its approved reply tree |
| `POST` | `/api/v1/questions/:id/discussions` | `{ "displayName": "Asha", "message": "...", "parentId": null }` | Post comment/reply (rate-limited, same-origin protected, sets session cookie) |

### Tests
| Method | Path | Query / Body | Description |
|---|---|---|---|
| `GET` | `/api/v1/tests` | `category=<slug>` (optional), `page=1`, `limit=20` | List active mock tests |
| `GET` | `/api/v1/tests/:slug` | — | Get test instructions, duration, marking scheme |
| `POST` | `/api/v1/tests/:slug/start` | `{}` | Creates server-timed `TestAttempt`, sets HMAC `HttpOnly` session cookie, returns attempt without grading snapshot |

### Attempts
> All attempt endpoints enforce ownership via the `prepbix_sid` HTTP-only signed session cookie.

| Method | Path | Body | Description |
|---|---|---|---|
| `GET` | `/api/v1/attempts/:id` | — | Get active attempt state (auto-finalizes server-side if expired) |
| `PATCH` | `/api/v1/attempts/:id/answers` | `{ "questionId": "<id>", "selectedOptionId": "b" \| null, "version": 4 }` | Save, update, or clear an answer (rejects after expiry/submit) |
| `POST` | `/api/v1/attempts/:id/submit` | `{}` | Idempotent atomic submission & server-side scoring |
| `GET` | `/api/v1/attempts/:id/result` | — | Detailed score summary + per-question answer review & explanations (finalized attempts only) |

### Search
| Method | Path | Query | Description |
|---|---|---|---|
| `GET` | `/api/v1/search` | `q=<term>` (2–100 chars), `type=all\|categories\|questions\|topics\|tests\|articles`, `page=1`, `limit=10` | Paged category names, topics, tests, articles and questions. Returns counts for each group, including categories. A question link resolves its current practice page and fragment. |

### Articles
| Method | Path | Query | Description |
|---|---|---|---|
| `GET` | `/api/v1/articles` | `type=<articleType>` (optional), `page=1`, `limit=12` | Paginated published articles |
| `GET` | `/api/v1/articles/:slug` | — | Single article detail |

### Health
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/health` | Reports app uptime, MongoDB connection status, Redis connection status, and cache degraded flag (`200` when MongoDB up, `503` when MongoDB down) |


## Attempt concurrency and review

Active responses include an `answerVersions` map keyed by question ID. A client that sends a positive safe integer `version` on PATCH must increase it for every edit of that question, including clears. A stale version returns 409. Older clients may omit the field. The browser serializes edits per question, retains unsaved choices for retry and waits for successful saves before manual submission. Review flags and palette position are browser-local.

Finalization compares the stored answers with the snapshot being graded. A concurrent change causes a re-read and recalculation on the server. Results include `attemptedCount` and `accuracy` (percent correct among attempted questions, zero if none). Attempt responses use private, no-store caching. No additional REST routes are required.
