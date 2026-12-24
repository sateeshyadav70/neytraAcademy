# Redis Caching Strategy — NeyTraAcademy

## 1. Architecture Pattern

NeyTraAcademy uses the **Cache-Aside (Lazy Loading)** pattern via `ioredis` with **namespace version counters** instead of dangerous `KEYS` or `FLUSHALL` commands.

- **Key Prefix**: Controlled via `REDIS_KEY_PREFIX` (default `indiabix`).
- **Global Namespace Version Keys**:
  - `indiabix:ns:categories` → integer version (e.g. `3`)
  - `indiabix:ns:topics` → integer version
  - `indiabix:ns:questions` → integer version
  - `indiabix:ns:tests` → integer version
  - `indiabix:ns:search` → integer version
  - `indiabix:ns:articles` → integer version
  - `indiabix:ns:discussions:{questionId}` → per-question integer version

When data changes, the service calls `invalidateNamespace(ns)` which performs an `O(1)` atomic `INCR` on the namespace version key. Old keys expire naturally via TTL without blocking Redis!

---

## 2. Key Naming & TTL Matrix

| Domain | Key Format | Default TTL |
|---|---|---|
| Categories list / slug | `{prefix}:v{ns}:categories` / `{prefix}:v{ns}:category:{slug}` | `3600s` (1h) |
| Topics list / detail | `{prefix}:v{ns}:topics:{categorySlug\|all}` / `{prefix}:v{ns}:topic:{id}` | `1800s` (30m) |
| Questions list / detail | `{prefix}:v{ns}:questions:{topicId}:{difficulty\|all}:{page}:{limit}` / `{prefix}:v{ns}:question:{id}` | `600s` (10m) |
| Test listings / detail | `{prefix}:v{ns}:tests:{categorySlug\|all}:{page}:{limit}` / `{prefix}:v{ns}:test:{slug}` | `900s` (15m) |
| Search results | `{prefix}:v{ns}:search:{type}:{sha256(normalizedQuery)}:{page}:{limit}` | `300s` (5m) |
| Articles list / detail | `{prefix}:v{ns}:articles:{type\|all}:{page}:{limit}` / `{prefix}:v{ns}:article:{slug}` | `1800s` (30m) |
| Discussions | `{prefix}:v{qNs}:discussions:{questionId}:{page}:{limit}` | `60s` (1m) |

> **Security Rule**: User-specific `TestAttempt` records, `gradingSnapshot` payloads, and `correctOptionId` in public question responses are **never** stored in public Redis caches.

---

## 3. Cache Invalidation Triggers

| Mutation Event | Invalidated Namespaces |
|---|---|
| Category created/updated/deleted | `categories`, `topics`, `tests`, `search` |
| Topic created/updated/deleted | `topics`, `questions`, `search` |
| Question created/updated/deleted | `questions`, `search` |
| Test created/updated/deleted | `tests`, `search` |
| Article created/updated/deleted | `articles`, `search` |
| Discussion posted/moderated | `discussions:{questionId}` |
| Database Seeder completed | `categories`, `topics`, `questions`, `tests`, `articles`, `search` |

---

## 4. Connection Resilience & Fallback

- **Short bounded timeouts**: `connectTimeout: 2000ms`, `commandTimeout: 1000ms`, `maxRetriesPerRequest: 1`, `enableOfflineQueue: false`.
- **Single-flight connection**: Module-level cached client on `globalThis` to prevent leaks during Next.js dev hot reload.
- **Zero-crash fallback**: Any Redis error during `get`, `set`, `del`, or `incr` is caught, logged with structured metadata (`cache_error`), and falls through cleanly to MongoDB.
- **Visibility**: `GET /api/v1/health` reports `redis: { status: "up" | "down" | "degraded", latencyMs }`.
- **Observability**: Every cache operation logs structured events (`cache_hit`, `cache_miss`, `cache_set`, `cache_invalidate`, `cache_error`) via Pino.

The cache treats a missing namespace counter as version 1. The first invalidation increments through 1 to 2 so the first comment or reply immediately bypasses the previous cached list. Search uses a `search:v2:` suffix to distinguish category-aware results. Public Server Components use the same services as the APIs. Request-scoped React memoization avoids a separate persistent page cache that could outlive Redis invalidations.
