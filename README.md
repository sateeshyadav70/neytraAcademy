# NeyTraAcademy · IndiaBIX Clone

An independently developed practice platform for aptitude, reasoning, programming and placement interviews. Work through a topic with explanations or take a timed test and review each answer.

![Next.js](https://img.shields.io/badge/Next.js-App%20Router-111111?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-116149?logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-ioredis-B42318?logo=redis&logoColor=white)

**Sateesh Kumar** · Full-Stack Developer recruitment assignment for **Velhu Global Solution**

[GitHub repository](https://github.com/sateeshyadav70/neytraAcademy) · [Local setup](#installation-and-local-setup) · [API reference](#api-reference) · [Verification results](#verification)

## Table of contents

- [Project overview](#project-overview) · [Features](#features) · [Technology stack](#technology-stack)
- [Prerequisites](#prerequisites) · [Installation and local setup](#installation-and-local-setup) · [Environment](#environment)
- [MongoDB configuration](#mongodb-configuration) · [Redis configuration and caching](#redis-configuration-and-caching)
- [Database seeder](#database-seeder) · [Commands](#commands)
- [System architecture](#system-architecture) · [Folder structure](#folder-structure) · [Database design](#database-design)
- [API reference](#api-reference) · [Request examples](#request-examples) · [Application workflows](#application-workflows)
- [Performance](#performance) · [Security and error handling](#security-and-error-handling)
- [Testing](#testing) · [Verification](#verification) · [Deployment](#deployment)
- [Technical decisions](#technical-decisions) · [Troubleshooting](#troubleshooting)
- [Limitations and future improvements](#limitations-and-future-improvements) · [Author and disclaimer](#author-and-disclaimer)

## Project overview

Students and job candidates can move from a formula to a worked example, retry a question, then apply it under time pressure. [IndiaBIX](https://www.indiabix.com/) inspired the subject directory and practice flow. The repository supplies its own question generators, explanations, sample discussions and articles.

The assignment demonstrates how one Next.js application can serve both public study material and private test attempts. Public reads share Redis entries across requests. MongoDB stores content, comments and the exact questions and grading rules used for each attempt. This separation allows multiple application instances to serve the same learner while keeping grading on the server.

**A short evaluator walkthrough** — After setup, open [Percentage](http://localhost:3000/practice/arithmetic-aptitude/percentage). Choose an answer, retry, open **Discuss** and bookmark the question. Start the [Arithmetic Aptitude Quick Drill](http://localhost:3000/online-test/arithmetic-aptitude-quick-drill), save one answer, refresh, then submit. Inspect the review in the same browser and try its URL in a private window to check ownership.

## Features

| Area | What you can do |
| --- | --- |
| Navigation | Browse responsive category and topic directories, follow breadcrumbs, use keyboard search suggestions and open results at a specific question. |
| Practice | Read formulas, filter by difficulty, work through five questions per exercise, check an option or reveal the solution. View code, data tables and optional charts. Print the exercise, copy a link or save a browser-local bookmark. |
| Discussion and reading | Post a comment or reply under a question. Read interview guides, group discussion topics, sample placement papers, technical interview notes, general knowledge and dated current affairs. |
| Timed tests | Start a fixed or randomized test, navigate the palette, mark for review, change or clear answers, retry failed saves and resume after refresh. Review timing, marks, accuracy and explanations by outcome. |
| Backend | Versioned REST handlers share domain services, Mongoose references, input validation, paginated queries, error responses and a repeatable seeder. The server enforces ownership, expiry and scoring. |
| Performance | Server Components, indexed and projected reads, versioned Redis entries, request memoization, deferred components, viewport observation and browser priority hints reduce repeated work. |

## Technology stack

Versions below come from [package-lock.json](package-lock.json) and the installed package manifests. Where they differ, the first value is the lockfile target and the second is the version found in the original working directory. Use [package.json](package.json) for engine constraints and `npm ci` for a reproducible checkout.

| Technology | Version | Purpose | Implementation |
| --- | --- | --- | --- |
| Node.js / npm | 22.x / ≥10 | One runtime and dependency tree | Development checks used 22.13.1 / 10.9.2 |
| Next.js | 16.5.3 / 15.5.12 | Server rendering and HTTP routing in one process | [App Router](src/app), [configuration](next.config.ts) |
| React / React DOM | 19.3.1 / 19.1.0 each | Server-rendered pages with interactive components | [Layout](src/app/layout.tsx), [components](frontend/components) |
| TypeScript | 5.9.3 | Strict types for route inputs and returned data | [Compiler and aliases](tsconfig.json), [API types](src/types/api.ts) |
| MongoDB / Node driver | 8.0 Compose image · driver 7.9.1 / 6.20.0 | Persistent documents, aggregation and conditional updates | [Compose](docker-compose.yml), via Mongoose |
| Mongoose | 9.13.6 / 8.24.15 | Schemas, indexes, queries and connection reuse | [Database manager](backend/lib/database/mongoose.ts), [modules](backend/modules) |
| Redis / ioredis | 7.4-alpine Compose image · client 5.11.1 | Expiring public reads and shared rate counters | [Redis client](backend/lib/redis/client.ts) |
| @upstash/redis and @upstash/ratelimit | 1.41.1 and 2.2.4 | HTTP cache, health checks and fixed-window limits | [REST client](lib/redis.ts), [rate limiter](backend/lib/security/rate-limit.ts) |
| Zod | 4.6.7 / 3.25.76 | Validate untrusted input and configuration at runtime | [Environment](backend/config/env.ts), [shared schemas](backend/lib/validation) |
| Pino | 9.14.0 | Structured logs and field redaction | [Logger](backend/lib/logger/index.ts) |
| server-only | 0.0.1 | Guard server imports in the catalog adapter | [Catalog](frontend/lib/api/catalog.ts) |
| Tailwind CSS / @tailwindcss/postcss | 4.3.5 each | Utilities alongside responsive and print styles | [PostCSS](postcss.config.mjs), [CSS](frontend/styles/globals.css) |
| Geist / Lucide React | Geist 1.10.0 / missing locally · Lucide 0.511.0 | Bundled font and SVG controls | [Layout](src/app/layout.tsx), [practice](frontend/components/shared/PracticeWorkspace.tsx) |
| Lenis / Motion | 1.3.32 / 12.43.0 respectively | Conditional smooth scrolling and transitions | [Scroll provider](frontend/components/layout/SmoothScrollProvider.tsx), [reveal](frontend/components/shared/Reveal.tsx) |
| Intersection Observer / Priority Hints | Browser APIs | Defer offscreen work and signal resource priority | [Visibility hook](frontend/hooks/useIntersectionReveal.ts), [home](src/app/page.tsx) |
| tsx / dotenv | 4.23.16 / 16.6.1 respectively | Run typed maintenance scripts with environment files | [Scripts](backend/scripts) |
| Vitest / Playwright Test | 3.2.7 / 1.66.1 respectively | Service tests and Chromium workflows | [Vitest](vitest.config.ts), [Playwright](playwright.config.ts) |
| ESLint / eslint-config-next | ESLint 9.39.5 · config 16.5.3 / 15.5.12 | Next.js and TypeScript rules | [Flat config](eslint.config.mjs) |
| Type declarations | @types/node 22.20.8 · @types/react and @types/react-dom 19.1.2 | Compile-time platform and JSX types | [Dev dependencies](package.json) |

## Prerequisites

Install Git, Node.js 22.x and npm 10 or later. Use Docker with Compose v2 for the two data services, or supply a MongoDB server and either Upstash REST credentials or a Redis-compatible TCP endpoint. The Compose versions above are reproducible local choices. The application runs on the host. There is no separate frontend installation.

```sh
git --version
node --version
npm --version
docker --version
docker compose version
```

Skip Docker checks for native or hosted services. For native installations check `mongosh --version` and `redis-cli --version`. The browser suite also needs Chromium or an installed Chrome channel.

## Installation and local setup

Run the commands from the project root after step 2. The examples work in PowerShell and POSIX shells except where labeled. On Windows, use `npm.cmd` and `npx.cmd` if PowerShell blocks script shims.

**1. Clone the configured repository.** If you already have the assignment files, use that copy. The checkout must include `package.json`, `src`, `frontend` and `backend`. A README-only checkout cannot run the app.

```sh
git clone https://github.com/sateeshyadav70/neytraAcademy.git indiabix-clone
```

**2. Enter the directory.**

```sh
cd indiabix-clone
```

**3. Install the locked dependencies**, including development tools for the seed scripts. Use a fresh checkout because `npm ci` replaces the installed dependency tree.

```sh
npm ci
```

**4. Create a local configuration** if you do not already have one.

```powershell
# Windows PowerShell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

```sh
# Linux or macOS
test -f .env.local || cp .env.example .env.local
```

Generate a secret in a private terminal. Replace the `SESSION_SECRET` placeholder in `.env.local` with the output. Check both service URLs before any database writes.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

**5. Start MongoDB.** For a native or Atlas server, follow [MongoDB configuration](#mongodb-configuration) instead of starting a second server on the same port.

```sh
docker compose up -d mongodb
```

**6. Start Redis.** For an existing service see [Redis configuration](#redis-configuration-and-caching). With Compose, wait for both services to be healthy.

```sh
docker compose up -d redis
docker compose ps
docker compose exec mongodb mongosh --quiet --eval "db.adminCommand('ping')"
docker compose exec redis redis-cli ping
```

Expect `ok: 1` and `PONG`. The [Compose file](docker-compose.yml) publishes only loopback ports 27017 and 6379. Named volumes persist across `docker compose down`. You can start both services together with `docker compose up -d`.

**7. Prepare the database.** Use an isolated development database. The seed updates matching sample content.

```sh
npm run seed:validate
npm run db:indexes
npm run seed
npm run seed:verify
```

**8. Start the development server.**

```sh
npm run dev
```

**9. Open [http://localhost:3000](http://localhost:3000).** The category directory should have content. Select **Arithmetic Aptitude → Percentage**.

**10. Verify the API and data services** in a second terminal.

```powershell
(Invoke-RestMethod http://localhost:3000/api/v1/health).data | ConvertTo-Json -Depth 5
(Invoke-RestMethod http://localhost:3000/api/v1/categories).data.Count
```

```sh
curl -i http://localhost:3000/api/v1/health
curl -sS http://localhost:3000/api/v1/categories
```

Check `data.status`, both entries in `data.services` and the catalog. A fresh seed has ten categories. HTTP 200 alone also covers degraded Redis. Stop Next.js with Ctrl+C.

## Environment

[.env.example](.env.example) supplies the application settings below. [env.ts](backend/config/env.ts) parses and caches them on first use. Restart the server after edits. The maintenance scripts load `.env.local` then `.env` with dotenv, preserving variables already set in the shell. Only `NEXT_PUBLIC_APP_URL` is intended for public use. Keep database URLs, tokens and the session secret in ignored files or your host's secret store.

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000
MONGODB_URI=mongodb://127.0.0.1:27017/prepbix
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
REDIS_URL=redis://127.0.0.1:6379
REDIS_KEY_PREFIX=indiabix
CACHE_TTL_SECONDS=600
LOG_LEVEL=info
SESSION_SECRET=replace-with-a-secure-random-string-at-least-32-chars
RATE_LIMIT_WINDOW_SECONDS=60
RATE_LIMIT_MAX_REQUESTS=120
```

| Variable | Required | Example | Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Outside Vercel in production | `http://localhost:3000` | Optional Vercel override for the canonical origin, metadata, sitemap and browser write checks. Use an exact HTTPS origin outside loopback, with no path, query or fragment. |
| `MONGODB_URI` | Production | `mongodb://127.0.0.1:27017/prepbix` | Include the database name. Accepts `mongodb://` or `mongodb+srv://`. |
| `UPSTASH_REDIS_REST_URL` | With Upstash REST | `https://<endpoint>.upstash.io` | Server-side HTTPS endpoint. Set both REST variables in `.env` to take precedence over TCP. |
| `UPSTASH_REDIS_REST_TOKEN` | With Upstash REST | From Upstash | Server-only read/write REST token for the same database. Never expose it to the browser. |
| `REDIS_URL` | Production without REST | `redis://127.0.0.1:6379` | Redis protocol URL. Hosted production requires `rediss://`. Runtime fallback still needs valid configuration. |
| `REDIS_KEY_PREFIX` | Default provided | `indiabix` | Use a distinct prefix per environment, 1–32 letters, digits, underscores or hyphens. |
| `CACHE_TTL_SECONDS` | Default provided | `600` | Integer 10–86400. Fallback for cache writes without an explicit TTL. Resource services pass their own TTLs. |
| `LOG_LEVEL` | Default provided | `info` | `trace`, `debug`, `info`, `warn`, `error`, `fatal` or `silent`. Tests default to silent. |
| `SESSION_SECRET` | Production, set locally too | Generate above | At least 16 characters. Production requires 32 or more after trimming and rejects prefixes `replace-with-` and `dev-only-`. Rotation invalidates existing session signatures. |
| `RATE_LIMIT_WINDOW_SECONDS` | Default provided | `60` | Integer 1–3600 for routes using the default window. |
| `RATE_LIMIT_MAX_REQUESTS` | Default provided | `120` | Integer 1–10000 per IP and default route bucket. Some routes override both settings. |

The development fallbacks use the local URLs above and an insecure development secret. The following runtime and test controls are separate from the sample file.

| Variable | Required | Example | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | Framework-managed | `production` | Development, test or production mode. Let Next.js set it. Use production mode for release scripts. |
| `TEST_REDIS_URL` | For live Redis test | `redis://127.0.0.1:6379` | Isolated test service for Vitest and Playwright. Export it before running tests. |
| `E2E_PORT` | No | `3187` | Playwright server port, integer 1024–65535. |
| `PLAYWRIGHT_CHANNEL` | No | `chrome` | Use an installed browser channel in place of Playwright's default Chromium. |
| `CI` | No | `true` | A nonempty value forbids focused Playwright tests and enables one retry. |

## MongoDB configuration

### Local server

The Compose service uses `mongo:8.0` with `mongo_data` mounted at `/data/db`. For a native server, start the installed MongoDB service or run `mongod` with an existing writable data directory. The following alternative assumes MongoDB Community binaries on PATH and a new directory outside the repository.

```sh
mkdir ../neytra-mongo-data
mongod --dbpath ../neytra-mongo-data --bind_ip 127.0.0.1 --port 27017
```

From a second terminal check the server and, after seeding, the stored count and indexes.

```sh
mongosh "mongodb://127.0.0.1:27017/prepbix" --quiet --eval "db.adminCommand('ping')"
mongosh "mongodb://127.0.0.1:27017/prepbix" --quiet --eval "db.questions.countDocuments({})"
mongosh "mongodb://127.0.0.1:27017/prepbix" --quiet --eval "db.testattempts.getIndexes()"
```

The URI selects `prepbix`. Index creation or the first write creates the database and collections. The local examples assume a private loopback server without authentication. Keep these ports private.

### Atlas

1. Create a cluster near the application and choose separate database names for preview and production.
2. Create a **database user** with read/write access scoped to the intended database. Give the release identity permission to create and inspect indexes and upsert seed records.
3. In network access, allow the actual outbound addresses of the app and the trusted seed runner, or configure supported private connectivity. Check the hosting plan's egress before restricting access.
4. Follow [Atlas driver connection setup](https://www.mongodb.com/docs/atlas/driver-connection/). Copy the Node.js SRV URI, insert the database name before the query string and URL-encode credential components. Store it as `MONGODB_URI`. A template is `mongodb+srv://<user>:<encoded-password>@<cluster-host>/prepbix?retryWrites=true&w=majority`.
5. With the intended environment loaded, run the four [database commands](#database-seeder) and inspect `data.services.mongodb.status` on the health endpoint.

### Connections and indexes

[connectToDatabase](backend/lib/database/mongoose.ts) reuses a ready Mongoose connection or shares an in-flight promise on `globalThis`. Pool bounds are 0–10 per server per process. Selection and connection timeouts are 5 seconds, socket timeout is 30 seconds and command buffering is disabled. Failed connects clear cached state for a later retry. Connection events are logged. Health performs an admin ping.

Automatic indexing is disabled in production. Run `npm run db:indexes` to create declared indexes for **all seven** models and print their names. It does not drop indexes. The seed explicitly creates indexes for only its six content models.

## Redis configuration and caching

### Connect a service

- **Compose** — `docker compose up -d redis` starts Redis 7.4 with append-only persistence, a 256 MB memory limit and `volatile-lru` eviction. Verify with `docker compose exec redis redis-cli ping`.
- **Native** — On Linux or macOS with Redis installed, start the service or run `redis-server --bind 127.0.0.1 --port 6379`. In another terminal run `redis-cli -h 127.0.0.1 -p 6379 ping`. Use Compose on Windows.
- **Upstash REST** — Save the [Upstash database](https://upstash.com/docs/redis/overall/getstarted) REST URL and token together in the ignored `.env` file. Leave the same keys out of `.env.local` because it loads first. Restart Next.js and check `data.services.redis.status` at `/api/v1/health`. The [SDK client](lib/redis.ts) uses a 1.5-second request timeout without retries. Cache reads, seed invalidation, health checks and rate limits use this client. The automated test suites clear both REST settings.
- **Managed TCP** — Choose a TCP service near the app, such as [Upstash with a Redis client](https://upstash.com/docs/redis/howto/connect-client). Copy the TLS URI into `REDIS_URL` using the form `rediss://<user>:<encoded-password>@<host>:<port>`. An HTTP REST endpoint cannot serve ioredis. Check support for `PING`, `GET`, `SET EX`, `DEL`, `INCR`, `TTL` and `MULTI/EXEC` with `EXPIRE NX`. Use a distinct prefix per database and protect non-expiring namespace counters from eviction.

The [TCP client](backend/lib/redis/client.ts) shares a lazy connection and pending connection promise per process. Connect timeout is 1500 ms, command timeout is 1000 ms, offline queuing is off and retries are bounded. A failure starts a five-second cooldown. Health can bypass it to ping Redis.

### Cache reads and invalidation

```mermaid
flowchart TD
    A[Service read] --> B{Redis client ready?}
    B -->|No| C[Read MongoDB]
    B -->|Yes| D[Read namespace version and build key]
    D --> E{Usable cached JSON?}
    E -->|Yes| F[Return public data]
    E -->|No| G[Fetch and map MongoDB data]
    G --> H[Try SET with EX]
    H --> F
    C --> F
    I[Seed or post a comment] --> J[Increment affected namespace versions]
    J -.-> D
```

[CacheService](backend/lib/redis/cache.ts) returns parsed JSON on a hit. A missing value, failed GET or invalid JSON triggers the source query. A failed SET still returns fresh data. With no client it bypasses caching. MongoDB remains authoritative for writes, grading and private attempts.

The full key is `{prefix}:v{version}:{suffix}`. The version comes from `{prefix}:ns:{namespace}` and defaults to 1 on a missing counter or read failure. Below, `category`, `difficulty` and article `type` default to `all` in list keys. The [TTL constants](src/lib/constants/index.ts) are in seconds.

| Resource | Cache key pattern (suffix) | TTL | Invalidation trigger |
| --- | --- | ---: | --- |
| Categories | `categories:all` or `category:{slug}` | 3600 | Seed → `categories` |
| Topics | `topics:{category}` or `topic:{id}` | 1800 | Seed → `topics` |
| Public questions | `questions:{topicId}:{difficulty}:{page}:{limit}` or `question:{id}` | 600 | Seed → `questions` |
| Test catalog | `tests:{category}:{page}:{limit}` or `test:{slug}` | 900 | Seed → `tests` |
| Published articles | `articles:{type}:{page}:{limit}` or `article:{slug}` | 1800 | Seed → `articles` |
| Search | `search:v2:{type}:{hash}:{page}:{limit}` | 300 | Seed → `search` |
| Discussion trees | `discussions:{questionId}:{page}:{limit}` | 60 | Comment, reply or seed touching that thread → `discussions:{questionId}` |

Search hashes the trimmed, lowercased query with collapsed whitespace using SHA-256. Rate counters use `{prefix}:rl:{bucket}:{ip}` on TCP. The Upstash limiter appends a fixed-window number. The first invalidation advances a missing counter through 1 to 2. Subsequent invalidations use one `INCR` per namespace. Old data expires naturally. There is no key scan or database flush. A failed invalidation can leave stale reads until expiry. Direct MongoDB edits do not trigger these hooks.

### Verify the cache locally

1. For this local TCP example, leave both Upstash REST settings unset. Set `LOG_LEVEL=debug` and a fresh `REDIS_KEY_PREFIX` in `.env.local`, restart the app and confirm Redis is `up` in health. Use `neytra_demo` for these examples.
2. Request the same URL twice before opening the directory in a browser. Look for `cache_miss`, `cache_set` and then `cache_hit` in server logs. In PowerShell use `curl.exe`.
3. On a disposable development database, rerun the seed. Check the counter and repeat the request. With a fresh prefix you should see a new version and a miss. Alternatively, open **Discuss**, post a reply and check the `cache_invalidate` log for that question only.

```sh
curl -sS http://localhost:3000/api/v1/categories
curl -sS http://localhost:3000/api/v1/categories
docker compose exec redis redis-cli TTL neytra_demo:v1:categories:all
npm run seed
docker compose exec redis redis-cli GET neytra_demo:ns:categories
curl -sS http://localhost:3000/api/v1/categories
docker compose exec redis redis-cli TTL neytra_demo:v2:categories:all
```

A populated key has a positive remaining TTL. If that prefix was already used, substitute the actual counter. On native Redis, omit `docker compose exec redis`.

## Database seeder

The [dataset builder](backend/scripts/seed/build-dataset.ts) combines [category, topic, test, article and discussion data](backend/scripts/seed/data) with [math, data interpretation and domain question generators](backend/scripts/seed/factories). The [seed types](backend/scripts/seed/types.ts) use readable slugs and stable keys until MongoDB assigns IDs. Use original or authorized educational content only. Unauthorized scraping is prohibited.

### Run and verify

```sh
npm run seed:validate
npm run db:indexes
npm run seed
npm run seed:verify
```

[Validation](backend/scripts/seed/validators/dataset-validator.ts) runs in memory. It checks minimum dataset sizes, unique natural keys and prompts (including code and tables), category/topic membership, option IDs and text, exactly one matching answer, explanation length, test pools and discussion parents. A failing validation prevents seed writes. The separate [index command](backend/scripts/db-indexes.ts) also provisions attempt indexes.

```mermaid
flowchart TD
    A[Build original dataset] --> B{Validation passes?}
    B -->|No| C[Report errors and stop]
    B -->|Yes| D[Connect and create content indexes]
    D --> E[Upsert categories and map slugs to IDs]
    E --> F[Upsert topics and map category plus topic]
    F --> G[Upsert questions and map seed keys]
    G --> H[Upsert fixed and random tests]
    H --> I[Upsert articles]
    I --> J[Upsert discussion roots then replies]
    J --> K[Try Redis namespace invalidation]
    K --> L[Count documents and disconnect]
    L --> M[Run separate database verification]
```

The [writer](backend/scripts/seed/index.ts) resolves each parent before writing its children. It uses unordered `bulkWrite` batches of `updateOne` operations with `upsert: true` for the first five collections. `$set` refreshes content and flags, while `$setOnInsert` supplies identifying fields.

| Collection | Record count | Description and matching key |
| --- | ---: | --- |
| `categories` | 10 | Top-level subjects by `slug` |
| `topics` | 55 | Formulas and instructions by `categoryId + slug` |
| `questions` | 570 | Original prompts by `seedKey`, including 20 with code and 50 with tables. Options, answer and explanation are stored together. |
| `tests` | 22 | 11 fixed and 11 random definitions by `slug` |
| `articles` | 32 | Published preparation resources by `slug` |
| `discussions` | 60 | 40 roots and 20 replies by `questionId + anonymousSessionId` using `seed:<seedKey>` markers |

These are generated counts validated in memory and asserted on the first seed in the isolated MongoDB integration test. `testattempts` receives no seed records. A working database may have extra content. The seed prints full collection counts.

- **Test construction** — Questions are grouped by topic in seed-key order. Fixed tests take turns across the configured groups until full. Random tests store a count and optional topic and difficulty rules for selection at start. Total marks are rounded to two decimals.
- **Discussion mapping** — `findOneAndUpdate` upserts approved roots first, then resolves each reply's `parentId`. A partial unique index applies to seed markers, leaving normal user comments independent.
- **Repeatability** — Run `npm run seed` again, followed by `npm run seed:verify`. Without other writes, counts and IDs should stay stable. Matching seed fields can change. Removed seed entries are not pruned. The integration test compares IDs, preserves a manual comment and checks duplicate-key rejection.
- **Verification** — [verify.ts](backend/scripts/seed/verify.ts) reports `valid`, counts, `errorCount` and up to 20 errors. It checks expected keys, duplicate prompts, relationships, options, explanations, marks, eligibility and pool sizes. It does not grade the educational accuracy of every solution.
- **Recovery** — The CLI reports failures, sets a nonzero exit code and closes connections. Writes span multiple batches without a transaction. Correct the failing data or configuration, rerun once and verify. A Redis outage can skip invalidation even when the writes succeed.

## Commands

Run these [package scripts](package.json) from the root.

| Command | Purpose | When to use |
| --- | --- | --- |
| `npm run dev` | Start Next.js development mode | Local iteration |
| `npm run build` | Compile the production app | Before release or Playwright |
| `npm run start` | Serve an existing production build | Local production smoke check |
| `npm run lint` | Run ESLint across the project | Review Next.js and TypeScript rules |
| `npm run typecheck` | Run `tsc --noEmit` | Check application and test types |
| `npm run test` | Run Vitest unit tests | Fast checks without live services |
| `npm run test:integration` | Run Vitest workflows | With local MongoDB and optional test Redis |
| `npm run test:all` | Run both Vitest suites | Combined service checks, excludes Playwright |
| `npm run test:e2e` | Run Playwright | After a successful build with MongoDB and Chromium |
| `npm run seed:validate` | Validate generated records | Before database changes |
| `npm run db:indexes` | Create and list declared indexes | Provision a database or apply new index definitions |
| `npm run seed` | Upsert the original dataset | Populate or refresh seed-owned content |
| `npm run seed:verify` | Inspect stored records | Check relationships and duplicates after a seed |

## System architecture

### High-level design

```mermaid
flowchart TB
    U[Browser] -->|Navigation| P[App Router pages and layouts]
    P -->|HTML and React payload| U
    U -->|Interactive requests| R[Node.js Route Handlers]
    R --> C[Controllers and validation]
    C --> S[Domain services]
    P -->|Direct calls| S
    C -->|Rate limits| K[(Redis)]
    S -->|Public cache| K
    S --> Q[Repositories]
    Q --> M[Mongoose models]
    S -->|Related records and aggregation| M
    M --> D[(MongoDB)]
    T[Seed and index scripts] --> M
    T -->|Seed invalidation| K
```

The project is a modular monolith. The **application layer** is the App Router. [Server-side catalog helpers](frontend/lib/api/catalog.ts) call services directly and memoize repeated reads during rendering. [Client components](frontend/components) use the [browser client](frontend/lib/api/client.ts) for actions and suggestions. Both paths share the same business rules.

The **service layer** chooses cache policy, enforces test rules and assembles response objects. **Repositories** encapsulate most queries, projections, pagination and conditional updates. Services also query related models directly for counts, category metadata and test selection. **Mongoose models** define document constraints and indexes. Search reads existing collections and has no separate model.

### API request lifecycle

```mermaid
sequenceDiagram
    participant B as Browser
    participant R as Route handler
    participant C as Controller
    participant S as Service
    participant K as Redis
    participant D as Repository and MongoDB
    B->>R: HTTP request
    R->>C: Request and path parameters
    C->>C: Request ID, origin on writes, rate limit and validation
    alt Rejected request
        C-->>R: Normalized error
    else Accepted request
        C->>S: Parsed input and session when needed
        opt Cacheable public read
            S->>K: Look up versioned key
            K-->>S: Value or miss
        end
        opt Uncached operation or miss
            S->>D: Read or conditionally update
            D-->>S: Documents or write result
            S->>S: Map fields for this operation
        end
        S-->>C: Data or application error
        C-->>R: JSON envelope and headers
    end
    R-->>B: HTTP status and request ID
```

[Route handlers](src/app/api/v1) pass requests to module controllers. Controllers translate exceptions into [shared responses](backend/lib/responses/index.ts). The [health handler](src/app/api/v1/health/route.ts) directly checks both services in parallel. Server-rendered pages bypass the HTTP controller and its rate limiter.

## Folder structure

The tree groups repeated route and module files. Each domain keeps its own model, repository, service and controller where applicable.

```text
indiabix-clone/
├── backend/
│   ├── config/env.ts                 Environment parsing and production checks
│   ├── lib/
│   │   ├── database/mongoose.ts      Pool, lifecycle and database health
│   │   ├── redis/                    Client, health and cache-aside service
│   │   ├── security/                 Origin, rate limit and session helpers
│   │   ├── errors/                   Error classes and normalization
│   │   ├── responses/                JSON envelopes and request IDs
│   │   ├── logger/                   Pino configuration
│   │   ├── utils/                    Query normalization, hashing, shuffle and IP
│   │   └── validation/               Shared Zod schemas and JSON reader
│   ├── modules/
│   │   ├── article/
│   │   ├── attempt/
│   │   ├── category/
│   │   ├── discussion/
│   │   ├── question/
│   │   ├── search/
│   │   ├── test/
│   │   └── topic/
│   └── scripts/
│       ├── db-indexes.ts
│       └── seed/
│           ├── data/
│           ├── factories/
│           ├── validators/
│           ├── build-dataset.ts
│           ├── types.ts
│           ├── index.ts
│           ├── validate.ts
│           └── verify.ts
├── frontend/
│   ├── components/                   Layout, navigation, practice, tests and review
│   ├── hooks/                        Bookmarks, viewport observation and queued saves
│   ├── lib/api/                      Server catalog and browser HTTP adapters
│   └── styles/globals.css            Tailwind, responsive, print and motion rules
├── src/
│   ├── app/
│   │   ├── api/v1/                   Versioned Node.js handlers
│   │   ├── practice/[categorySlug]/[topicSlug]/
│   │   ├── online-test/[testSlug]/
│   │   ├── attempt/[attemptId]/
│   │   ├── result/[attemptId]/
│   │   ├── articles/[slug]/
│   │   ├── bookmarks/
│   │   ├── search/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── robots.ts
│   │   └── sitemap.ts
│   ├── lib/
│   │   ├── constants/                Enums, branding, cache and pagination
│   │   └── utilities/                Route and time formatting
│   └── types/api.ts                  Shared response contracts
├── lib/redis.ts                      Shared Upstash REST client
├── public/                           Local SVG assets
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── helpers/
│   └── e2e/
├── docs/                             Design notes, walkthrough and runbook
├── .env.example
├── .gitignore
├── docker-compose.yml
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── package-lock.json
├── playwright.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── vitest.config.ts
└── README.md
```

For a complete module follow [question controller](backend/modules/question/controller.ts) → [validation](backend/modules/question/validation.ts) → [service](backend/modules/question/service.ts) → [repository](backend/modules/question/repository.ts) → [model](backend/modules/question/model.ts). The [mapper](backend/modules/question/mapper.ts) selects response fields defined in [types](backend/modules/question/types.ts). See the [project walkthrough](docs/PROJECT_WALKTHROUGH.md), [high-level design](docs/HLD.md) and [low-level design](docs/LLD.md) for background.

## Database design

```mermaid
erDiagram
    categories ||--o{ topics : contains
    categories ||--o{ tests : groups
    topics ||--o{ questions : contains
    topics }o--o{ tests : restricts_random_pool
    questions }o--o{ tests : supplies_fixed_items
    tests ||--o{ testattempts : starts
    questions ||--o{ discussions : receives
    discussions o|--o{ discussions : parents
    articles {
        ObjectId _id PK
        string slug UK
        string type
    }
```

Topics, questions, tests and discussions reference their parents by ObjectId. Fixed tests reference reusable questions. Random rules may reference several topics. Articles stand alone. An attempt embeds the displayed questions and private grading data with string question IDs so edits to the catalog do not change a saved exam. Options and formulas are embedded because they are consumed with their parent. Mongoose references do not enforce foreign keys. Services and seed checks verify membership.

### Schema reference

Every collection has an ObjectId `_id`, Date `createdAt` and `updatedAt`, and no version key. Fields are required unless marked `?`. Values after `=` are defaults. Ranges on strings give character counts. All slug fields trim and lowercase input and require alphanumeric groups separated by single hyphens.

| Collection | Required fields and constraints | Defaults and optional fields |
| --- | --- | --- |
| [categories](backend/modules/category/model.ts) | `name` string 2–100, `slug` string 2–100, `description` string ≤500 | `icon` string ≤60 = `BookOpen`, `displayOrder` number ≥0 = 0, `isActive` boolean = true |
| [topics](backend/modules/topic/model.ts) | `categoryId` ObjectId, `name` and `slug` strings 2–120, `description` string ≤600 | `formulas?` array = [], `instructions?` string ≤1500 defaults to practice guidance, `displayOrder` number ≥0 = 0, `isActive` boolean = true |
| [questions](backend/modules/question/model.ts) | `topicId` ObjectId, `seedKey` string ≤160, `questionText` string 5–3000, `options` array of 2–6, `correctOptionId` string matching exactly one option, `explanation` string 10–4000 | `questionType` string = `single_choice`, `difficulty` string = `medium`, `tags?` string array = [], `codeSnippet?` and `tableData?` objects, `isActive` boolean = true |
| [tests](backend/modules/test/model.ts) | `categoryId` ObjectId, `title` string 3–180, `slug` string 2–140, `description` string ≤800, `durationSeconds` number 60–14400, `questionCount` number 1–100, `totalMarks` number ≥1 | `selectionMode` string = `fixed` or `random`, `questionIds?` ObjectId array = [], `selectionRules?` object, `instructions?` string array with four timer and saving instructions, `marksPerQuestion` number ≥0.25 = 1, `negativeMarking` number ≥0 = 0, `isActive` boolean = true |
| [discussions](backend/modules/discussion/model.ts) | `questionId` ObjectId, `anonymousSessionId` string ≤64, `displayName` string 2–60, `message` string 3–1500 | `parentId?` ObjectId = null, `status` string = `approved`, also accepts `hidden` or `flagged` |
| [articles](backend/modules/article/model.ts) | `title` string 4–220, `slug` string 2–160, `type` article enum, `description` string ≤600, `content` string 20–25000 | `tags?` string array = [], `publishedAt` Date = now, `sourceUrl?` string ≤500, `isFictionalSample` boolean = false, `isPublished` boolean = true |

A formula contains `label` (≤120), `expression` (≤300) and optional `note` (≤300). Options have unique string `id` values (≤32) and `text` (≤1000). A code snippet requires `language` (≤40) and `code` (≤8000). A table has string headers, rows of strings and an optional caption (≤240). Question types are `single_choice`, `true_false` and `code_output`. Difficulty is `easy`, `medium` or `hard`. Selection rules require a numeric `questionCount` of 1–100 and optionally include `topicIds` and `difficulty`.

#### Test attempts

| [testattempts](backend/modules/attempt/model.ts) fields | Type and purpose |
| --- | --- |
| `anonymousSessionId`, `testId`, `testSlug`, `testTitle` | Owner string ≤64, test ObjectId and copied strings |
| `marksPerQuestion`, `negativeMarking`, `totalMarks`, `durationSeconds` | Numbers copied or calculated at start. Penalty defaults to 0. |
| `questionsSnapshot` | Array of string question IDs, numeric order, prompt, type, options, difficulty and optional code/table data |
| `gradingSnapshot` | Private array of question ID, string option ID array, correct ID and explanation |
| `selectedAnswers?`, `answerVersions?` | Mixed objects keyed by question ID, both default to empty objects |
| `startedAt`, `expiresAt`, `submittedAt?` | Dates. Submission defaults to null. |
| `status` | String, initially `in_progress`, then `submitted` or `expired` |
| `correctCount`, `incorrectCount`, `unansweredCount`, `score`, `percentage`, `timeTakenSeconds` | Numbers defaulting to 0. Review and accuracy are computed for the result response. |

### Declared indexes

Fields are ascending unless prefixed by `-`. Each collection also has its normal `_id` index.

| Collection | Unique keys | Compound access paths | Text index fields |
| --- | --- | --- | --- |
| categories | `slug` | `isActive, displayOrder` | — |
| topics | `categoryId, slug` | `categoryId, isActive, displayOrder` | `name, description` |
| questions | `seedKey` | `topicId, isActive, _id` and `topicId, isActive, difficulty, _id` | `questionText, tags` |
| tests | `slug` | `categoryId, isActive, -createdAt` | `title, description` |
| testattempts | — | `anonymousSessionId, -createdAt` and `status, expiresAt` | — |
| discussions | `questionId, anonymousSessionId` for seed markers only | `questionId, status, -createdAt` and `questionId, status, parentId, -createdAt, -_id` | — |
| articles | `slug` | `type, isPublished, -publishedAt` | `title, description, tags` |

Compound keys put common equality filters before ordering fields. The two question indexes support ordered practice with and without difficulty. The discussion marker filter covers strings from `seed:` inclusive to `seed;` exclusive. The expiry index is a normal compound index. It does not delete attempts. [Search](backend/modules/search/repository.ts) currently uses escaped regular expressions, so the declared text indexes do not provide full-text ranking for this endpoint.

## API reference

Base URL for development is `http://localhost:3000/api/v1`. Append each path below. The [route tree](src/app/api/v1) exposes 21 method/path combinations in 20 handler files. **Public** requires no sign-in. **Issue** accepts an anonymous visitor and sets a cookie if needed. **Owner** requires the original signed `prepbix_sid`. Cached means the service can read a public Redis entry. HTTP responses use `Cache-Control: private, no-store`.

| Method | Endpoint | Description | Authentication | Cached |
| --- | --- | --- | --- | --- |
| GET | `/categories` | 200 · active categories with topic counts | Public | Yes |
| GET | `/categories/:slug` | 200 · category and topics with question counts | Public | Yes |
| GET | `/topics` | 200 · active topics, optionally by category | Public | Yes |
| GET | `/topics/:id` | 200 · topic with formulas and instructions | Public | Yes |
| GET | `/questions` | 200 · page of practice questions | Public | Yes |
| GET | `/questions/:id` | 200 · public prompt and choices | Public | Yes |
| POST | `/questions/:id/check` | 200 · validate one option and explain | Public | No |
| GET | `/questions/:id/explanation` | 200 · reveal the practice solution | Public | No |
| GET | `/questions/:id/discussions` | 200 · approved roots and replies | Public | Yes |
| POST | `/questions/:id/discussions` | 201 · create a comment or reply | Issue | No |
| GET | `/tests` | 200 · paginated test summaries | Public | Yes |
| GET | `/tests/:slug` | 200 · instructions and marking rules | Public | Yes |
| POST | `/tests/:slug/start` | 201 · create a timed attempt | Issue | No |
| GET | `/attempts/:id` | 200 · attempt state and saved answers | Owner | No |
| PATCH | `/attempts/:id/answers` | 200 · save, change or clear one selection | Owner | No |
| POST | `/attempts/:id/submit` | 200 · finalize or return the stored result | Owner | No |
| GET | `/attempts/:id/result` | 200 · score and per-question review | Owner | No |
| GET | `/articles` | 200 · published article summaries | Public | Yes |
| GET | `/articles/:slug` | 200 · full published article | Public | Yes |
| GET | `/search` | 200 · grouped counts and one page of matches | Public | Yes |
| GET | `/health` | 200 or 503 · MongoDB and Redis health | Public | No |

### Request and response conventions

- `:id`, `topicId`, `questionId` and non-null `parentId` are 24 hexadecimal characters. A `:slug` or `category` is a trimmed 1–120 character lowercase alphanumeric slug with single separating hyphens.
- Only the query fields and bodies documented below are needed. GET requests have no body. Start and submit do not read a body. Send JSON for check, discussion creation and answer updates. The shared reader caps these at 16 KiB.
- Paged endpoints accept integer `page` (1–10000, default 1) and `limit` (1–50). Success has `success: true`, `message` and `data`. Paged responses add a sibling `meta` with `page`, `limit`, `total` and `totalPages` (minimum 1). Search puts results in `data.items`. Other paged endpoints return arrays in `data`.
- The response header `x-request-id` identifies the request. Errors use `success: false`, `message` and `error` containing `code`, `requestId` and optional `details`. See [status codes](#security-and-error-handling) for shared failures including 429, 500 and 503. Invalid path, query or JSON input returns 400. Write origin checks can return 403.

The following example shows the response to `GET /questions/invalid` with an illustrative request ID.

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [{ "path": "id", "message": "Must be a valid 24-character ObjectId" }],
    "requestId": "demo-request-001"
  }
}
```

### Categories and topics

- `GET /categories` takes no parameters. Each item has `id`, `name`, `slug`, `description`, `icon`, `displayOrder` and `topicCount`, ordered by display order then name.
- `GET /categories/:slug` adds `topics` with ID, name, slug, description, order and question count. Missing active category returns 404.
- `GET /topics?category=arithmetic-aptitude` accepts an optional category slug. An unknown category returns 404. Items include `categoryId`, available category name and slug, topic identity, description, order, instructions, formulas and question count.
- `GET /topics/:id` returns one such topic or 404. These four routes are unpaginated.

### Practice and discussions

- `GET /questions?topicId=…` requires the topic ID, accepts optional `difficulty` (`easy`, `medium`, `hard`) and defaults to five per page in ascending ID order. A well-formed ID with no matches yields an empty page. Each item includes `id`, `topicId`, `questionText`, `questionType`, `options`, `difficulty`, `tags` and optional `codeSnippet` or `tableData`.
- `GET /questions/:id` returns the same public shape. Detail, check and explanation return 404 for a missing or inactive question.
- `POST /questions/:id/check` requires `{"selectedOptionId":"a"}`. The trimmed string must contain 1–32 characters and belong to the question. An unknown option gives 400. An incorrect valid answer still gives 200 with `isCorrect: false`.
- `GET /questions/:id/explanation` returns `questionId`, `correctOptionId` and `explanation` without requiring a prior check.
- `GET /questions/:id/discussions` defaults to 20 approved roots per page, newest first. Counts exclude replies. Each root includes its approved `replies` tree, oldest first within each level. No matching threads yields an empty page.
- `POST /questions/:id/discussions` takes `displayName` (trimmed 2–60 letters, numbers, whitespace, dots, underscores or hyphens), `message` (trimmed 3–1500 characters) and optional nullable `parentId`. Missing question gives 404. An unapproved or unrelated parent gives 400. Returns `id`, `questionId`, `displayName`, `message`, `parentId` and `createdAt`.

### Tests and attempts

- `GET /tests` accepts optional `category` and defaults to 20 per page. Unknown category gives 404. Test summaries include `id`, `title`, `slug`, category ID and available labels, description, selection mode, question count, duration, instructions, total marks, marks per question and penalty.
- `GET /tests/:slug` returns one summary. Both this route and `POST /tests/:slug/start` return 404 for a missing active test. Start returns 400 if the active pool cannot supply the configured set. Each successful start creates a new attempt.
- Start, `GET /attempts/:id` and `PATCH /attempts/:id/answers` return the active response shape shown below. GET can finalize an overdue attempt and return its updated status without review fields.
- PATCH requires `questionId` and `selectedOptionId` (trimmed string of 1–32 characters or `null` to clear). Optional `version` must be a positive safe integer increasing per question, including clears. Nonmember questions or options give 400. A stale version, expiry or finalized attempt gives 409. Omission bypasses the version check.
- `POST /attempts/:id/submit` grades saved answers and returns the result. A repeated submission returns the existing result. `GET /attempts/:id/result` returns the same data after finalization, finalizes overdue attempts and returns 409 while a test is still active.
- All four owner endpoints return 404 for a missing attempt, 401 for a missing or invalid cookie on an existing attempt, and 403 for a different valid session. No attempt endpoint is paginated.

### Articles and search

- `GET /articles` defaults to 12 published summaries per page, newest first. Optional `type` accepts `interview_questions`, `group_discussion`, `placement_paper`, `technical_interview`, `general_knowledge` or `current_affairs`. Summaries have `id`, `title`, `slug`, `type`, `description`, `tags`, `publishedAt` and `isFictionalSample`.
- `GET /articles/:slug` adds `content` and optional `sourceUrl`. Missing or unpublished articles return 404.
- `GET /search` requires trimmed `q` of 2–100 characters. Optional `type` is `all` (default), `categories`, `topics`, `tests`, `articles` or `questions`. The default limit is 10 across all groups. Returns `query`, `type`, per-group `counts` and `items` with `id`, `entityType`, `title`, `snippet`, `href` and a badge. Invalid filters return 400. No matches yield 200 with an empty list.

### Health

`GET /health` takes no parameters. Read `data.status` even on a non-2xx response. The health handler deliberately uses the success envelope for the diagnostic report, including HTTP 503. It returns `uptimeSeconds`, `timestamp`, `cacheDegraded` and `services.mongodb` and `services.redis` with individual status and available diagnostics.

| MongoDB | Redis | HTTP | Overall status |
| --- | --- | ---: | --- |
| up | up | 200 | `healthy` |
| up | down | 200 | `degraded` |
| down | either | 503 | `unhealthy` |

## Request examples

These examples run against the local seed. IDs and timestamps in JSON are illustrative. Start with read-only requests. Use `curl.exe` on Windows PowerShell.

```sh
curl -sS "http://localhost:3000/api/v1/categories/arithmetic-aptitude"
curl -sS "http://localhost:3000/api/v1/topics?category=arithmetic-aptitude"
curl -sS "http://localhost:3000/api/v1/search?q=percentage&type=topics&limit=5"
curl -sS "http://localhost:3000/api/v1/articles?type=interview_questions&page=1"
curl -sS "http://localhost:3000/api/v1/tests/arithmetic-aptitude-quick-drill"
```

<details>
<summary>Practice, answer checking and a discussion post with Bash and curl</summary>

Run in one Bash session with Node.js 22. The final request writes a sample comment. The helper extracts actual IDs from API responses.

```bash
base=http://localhost:3000/api/v1
topic=$(curl -fsS "$base/topics?category=arithmetic-aptitude" | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).data.find(t=>t.slug==="percentage").id')
page=$(curl -fsS "$base/questions?topicId=$topic&limit=1")
echo "$page"
qid=$(printf '%s' "$page" | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).data[0].id')
curl -fsS -H 'Content-Type: application/json' -d '{"selectedOptionId":"a"}' "$base/questions/$qid/check"
curl -fsS "$base/questions/$qid/explanation"
curl -fsS "$base/questions/$qid/discussions"
curl -fsS -H 'Content-Type: application/json' -d '{"displayName":"Reader","message":"Is there a shorter method?","parentId":null}' "$base/questions/$qid/discussions"
```

An example using the seeded percentage question follows. The exact first record depends on MongoDB IDs.

```json
{
  "success": true,
  "message": "Questions fetched successfully",
  "data": [{
    "id": "660000000000000000000001",
    "topicId": "660000000000000000000002",
    "questionText": "What is 25% of 240?",
    "questionType": "single_choice",
    "options": [
      { "id": "a", "text": "60" },
      { "id": "b", "text": "72" },
      { "id": "c", "text": "45" },
      { "id": "d", "text": "84" }
    ],
    "difficulty": "easy",
    "tags": ["percentage", "arithmetic", "of"]
  }],
  "meta": { "page": 1, "limit": 1, "total": 12, "totalPages": 12 }
}
```

```json
{
  "success": true,
  "message": "Correct answer",
  "data": {
    "questionId": "660000000000000000000001",
    "selectedOptionId": "a",
    "isCorrect": true,
    "correctOptionId": "a",
    "explanation": "25% of 240 = (25 / 100) × 240 = 60."
  }
}
```

</details>

<details>
<summary>Start, save, submit and review with a single session</summary>

These requests create an attempt in your local database. Use the same hostname throughout. In Bash the cookie file is private and temporary.

```bash
(
  set -eu
  base=http://localhost:3000/api/v1
  jar=$(mktemp)
  trap 'rm -f "$jar"' EXIT
  start=$(curl -fsS -c "$jar" -X POST "$base/tests/arithmetic-aptitude-quick-drill/start")
  id=$(printf '%s' "$start" | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).data.id')
  body=$(printf '%s' "$start" | node -p 'const q=JSON.parse(require("fs").readFileSync(0,"utf8")).data.questions[0]; JSON.stringify({questionId:q.questionId,selectedOptionId:q.options[0].id,version:1})')
  curl -fsS -b "$jar" "$base/attempts/$id"
  curl -fsS -b "$jar" -X PATCH -H 'Content-Type: application/json' -d "$body" "$base/attempts/$id/answers"
  curl -fsS -b "$jar" -X POST "$base/attempts/$id/submit"
  curl -fsS -b "$jar" "$base/attempts/$id/result"
)
```

PowerShell keeps the cookie in a web session.

```powershell
$base = 'http://localhost:3000/api/v1'
$start = Invoke-RestMethod "$base/tests/arithmetic-aptitude-quick-drill/start" -Method Post -SessionVariable learner
$attempt = $start.data
$url = "$base/attempts/$($attempt.id)"
$q = $attempt.questions[0]
$edit = @{ questionId = $q.questionId; selectedOptionId = $q.options[0].id; version = 1 } | ConvertTo-Json
Invoke-RestMethod "$url/answers" -Method Patch -WebSession $learner -ContentType 'application/json' -Body $edit
Invoke-RestMethod "$url/submit" -Method Post -WebSession $learner
(Invoke-RestMethod "$url/result" -WebSession $learner).data | ConvertTo-Json -Depth 8
```

The following start and submit examples show one item from each ten-item array. The active response omits grading fields.

```json
{
  "success": true,
  "message": "Test attempt started successfully",
  "data": {
    "id": "660000000000000000000003",
    "testId": "660000000000000000000004",
    "testSlug": "arithmetic-aptitude-quick-drill",
    "testTitle": "Arithmetic Aptitude Quick Drill",
    "status": "in_progress",
    "startedAt": "2026-06-01T10:00:00.000Z",
    "expiresAt": "2026-06-01T10:10:00.000Z",
    "serverNow": "2026-06-01T10:00:00.000Z",
    "remainingSeconds": 600,
    "durationSeconds": 600,
    "marksPerQuestion": 1,
    "negativeMarking": 0,
    "totalMarks": 10,
    "questions": [{
      "questionId": "660000000000000000000001",
      "order": 1,
      "questionText": "What is 25% of 240?",
      "questionType": "single_choice",
      "options": [
        { "id": "a", "text": "60" },
        { "id": "b", "text": "72" },
        { "id": "c", "text": "45" },
        { "id": "d", "text": "84" }
      ],
      "difficulty": "easy"
    }],
    "answerVersions": {},
    "selectedAnswers": {}
  }
}
```

```json
{
  "success": true,
  "message": "Attempt submitted successfully",
  "data": {
    "id": "660000000000000000000003",
    "testId": "660000000000000000000004",
    "testSlug": "arithmetic-aptitude-quick-drill",
    "testTitle": "Arithmetic Aptitude Quick Drill",
    "status": "submitted",
    "startedAt": "2026-06-01T10:00:00.000Z",
    "expiresAt": "2026-06-01T10:10:00.000Z",
    "submittedAt": "2026-06-01T10:00:40.000Z",
    "durationSeconds": 600,
    "timeTakenSeconds": 40,
    "totalQuestions": 10,
    "correctCount": 1,
    "incorrectCount": 0,
    "unansweredCount": 9,
    "marksPerQuestion": 1,
    "negativeMarking": 0,
    "totalMarks": 10,
    "score": 1,
    "percentage": 10,
    "attemptedCount": 1,
    "accuracy": 100,
    "review": [{
      "questionId": "660000000000000000000001",
      "order": 1,
      "questionText": "What is 25% of 240?",
      "questionType": "single_choice",
      "options": [
        { "id": "a", "text": "60" },
        { "id": "b", "text": "72" },
        { "id": "c", "text": "45" },
        { "id": "d", "text": "84" }
      ],
      "difficulty": "easy",
      "selectedOptionId": "a",
      "correctOptionId": "a",
      "isCorrect": true,
      "isUnanswered": false,
      "explanation": "25% of 240 = (25 / 100) × 240 = 60."
    }]
  }
}
```

</details>

## Application workflows

### Practice and answer validation

1. The [practice route](src/app/practice) resolves category and topic slugs, then loads the question page and related tests concurrently. Public projections exclude `seedKey`, `correctOptionId` and `explanation`.
2. Selecting an option in [PracticeWorkspace](frontend/components/shared/PracticeWorkspace.tsx) posts its ID. The service reads a grading projection from MongoDB, checks option membership and returns correctness and the explanation. **View Answer** makes a separate explanation request. Neither operation stores a practice score.
3. **Try again** resets the local selection. [Bookmarks](frontend/hooks/useBookmarks.ts) use local storage. Opening a saved question resolves its current exercise and fragment.

### Online test and submission

[The test service](backend/modules/test/service.ts) restores configured order for fixed tests. Random tests use MongoDB `$sample` on active questions in eligible topics. If a requested difficulty has too few items, the service fills the gap from the same topics without duplicates and shuffles the pool.

```mermaid
flowchart TD
    A[Start test and issue or reuse session] --> B[Store ordered questions and private grading snapshot]
    B --> C[Show countdown and save versioned edits]
    C --> D[Submit or access after expiry]
    D --> E{Attempt exists and session owns it?}
    E -->|No| F[Return 404, 401 or 403]
    E -->|Yes| G{Already final?}
    G -->|Yes| H[Return stored result]
    G -->|No| I[Grade saved answers and choose submitted or expired]
    I --> J{Conditional MongoDB update matched?}
    J -->|Yes| H
    J -->|No| K[Reload latest attempt]
    K --> G
```

[The answer hook](frontend/hooks/useExamAnswers.ts) queues edits per question and retries failed saves on request. Manual submission waits for pending edits and blocks on unsaved errors. The timer uses the server's deadline and a monotonic browser clock. At zero the client attempts submission. If the browser closes, the next authorized read, save or submit can finalize the expired attempt. There is no background expiry worker.

[Finalization](backend/modules/attempt/service.ts) checks the session, `in_progress` state and the same selected answers used for grading in one conditional [MongoDB update](backend/modules/attempt/repository.ts). A concurrent change causes a re-read and, if needed, recalculation. Expiry caps the submission timestamp and elapsed time. Repeated submissions reuse the result.

| Metric | Calculation |
| --- | --- |
| Attempted | Correct + incorrect. Unanswered questions have no penalty. |
| Score | Correct × marks per question − incorrect × negative marking, rounded to two decimals. Scores may be negative. |
| Percentage | 100 × score / total marks, rounded to two decimals and floored at zero. Zero if total marks are nonpositive. |
| Accuracy | 100 × correct / attempted, rounded to two decimals. Zero when nothing was attempted. |

The [result page](src/app/result) verifies the cookie server-side. It redirects an unfinished attempt back to the exam. Only finalized results include the answer key and explanations.

### Search and cache invalidation

[SearchBox](frontend/components/search/SearchBox.tsx) debounces suggestions for 280 ms, requests five matches and aborts obsolete requests. The full [results page](src/app/search/page.tsx) calls the search service directly. On a cache miss, the repository escapes regex characters, counts matching groups in parallel and reads only the requested slices in category, topic, test, article and question order.

When a learner posts a reply, [the discussion service](backend/modules/discussion/service.ts) checks the question and approved parent, saves the message and increments the question's discussion namespace. The next read rebuilds the affected page. The seed invalidates all six public catalog/search namespaces and the seeded discussion namespaces. See [cache verification](#verify-the-cache-locally).

## Performance

| Optimization | Implementation file | Benefit |
| --- | --- | --- |
| Server Components and concurrent reads | [Home](src/app/page.tsx), [catalog](frontend/lib/api/catalog.ts) | Direct calls avoid self-HTTP. React `cache` shares reads within rendering. `Promise.all` overlaps independent work. |
| Redis cache-aside | [Cache service](backend/lib/redis/cache.ts) | Reuses mapped public data and paginated totals across requests. |
| Pool reuse | [Mongoose](backend/lib/database/mongoose.ts), [ioredis](backend/lib/redis/client.ts) | Concurrent callers share connection setup in a warm worker. |
| Compound indexes, projection, `lean()` and pagination | [Question model](backend/modules/question/model.ts), [repository](backend/modules/question/repository.ts) | Supports ordered topic reads, limits fetched fields and avoids hydrating read-only documents. |
| On-demand components | [Practice](frontend/components/shared/PracticeWorkspace.tsx), [chart](frontend/components/question/ChartToggle.tsx), [review](frontend/components/result/Review.tsx) | Dynamic imports split discussions, charts and the client-only performance visualization. |
| Intersection Observer | [Visibility hook](frontend/hooks/useIntersectionReveal.ts) | Default 120 px margin and 0.01 threshold. Stops observing after entry and falls back to visible when unsupported. |
| Browser priority hints | [Home](src/app/page.tsx), [suggestions](frontend/components/search/SearchBox.tsx), [comments](frontend/components/shared/DiscussionThread.tsx) | Eager, high-priority `next/image` for the dimensioned [study SVG](public/study.svg). Secondary reads request low priority. |
| Font and navigation | [Layout](src/app/layout.tsx), [directory](frontend/components/home/Directory.tsx) | Uses the packaged Geist Sans font and disables prefetch on dense topic links. |
| Lenis and Motion | [Scroll provider](frontend/components/layout/SmoothScrollProvider.tsx), [reveal](frontend/components/shared/Reveal.tsx) | Loads Lenis for fine pointers without reduced motion outside exams, destroys it on cleanup and configures Motion to respect user preferences. |

## Security and error handling

- [Session management](backend/lib/security/session.ts) signs a random 16-byte ID with HMAC-SHA256 and uses a timing-safe comparison. The `prepbix_sid` cookie is HttpOnly, SameSite=Lax, path `/`, valid for 30 days and Secure in production. Attempts are bound to this session. There is no account registration.
- [Origin checks](backend/lib/security/origin.ts) reject cross-site writes and incompatible Origin headers. Development also accepts the request origin. Clients without Origin or Fetch Metadata headers can use the API. [Next.js headers](next.config.ts) restrict framing, objects, form targets, device permissions and MIME sniffing.
- [Validation](backend/lib/validation/index.ts) constrains IDs and pagination. Controllers parse allowed inputs and repositories construct filters. Discussion text renders as text. The [body reader](backend/lib/validation/body.ts) bounds JSON before parsing.
- Public question and active attempt mappers omit grading data. Scores use saved answers and server snapshots. The practice explanation API is public, so these mock tests are unsuitable for proctored examinations.
- [Rate limits](backend/lib/security/rate-limit.ts) apply per route bucket and client IP. Upstash uses `Ratelimit.fixedWindow` with clock-aligned resets. TCP uses a Redis transaction with expiry from the first request. A Redis failure switches to a process-local map capped at 5000 buckets. Configure the proxy to overwrite forwarded IP headers. The health handler has no controller rate limit.

| Controller operations | Requests per IP per 60 seconds by default |
| --- | ---: |
| Standard reads | 120, configurable count and window |
| Check and explanation | 60 each |
| Search | 40 |
| Create comment or reply | 15 |
| Start test | 20 |
| Update answer | 120 |
| Submit attempt | 30 |

[Error normalization](backend/lib/errors/index.ts) maps Zod, casting, duplicate-key and selected connection errors to the following responses. Production hides unexpected exception messages and the health check omits the database name. Pino redacts configured sensitive fields. Use the request ID to correlate errors with logs.

| HTTP | Code | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` or `BAD_REQUEST` | Malformed input, invalid membership or unusable test pool |
| 401 | `UNAUTHORIZED` | Valid owner cookie required |
| 403 | `FORBIDDEN` | Other session or rejected write origin |
| 404 | `NOT_FOUND` | Requested resource unavailable |
| 409 | `CONFLICT` | Duplicate key, stale edit, closed attempt or premature review |
| 429 | `RATE_LIMIT_EXCEEDED` | Wait for `Retry-After` seconds |
| 500 | `INTERNAL_ERROR` | Unexpected failure |
| 503 | `SERVICE_UNAVAILABLE` | Recognized database selection or network failure. Health uses its own diagnostic envelope. |

## Testing

| Suite | What it exercises | Requirements |
| --- | --- | --- |
| [Vitest unit](tests/unit) | Validation, sessions, origins, production failures, grading, safe fields, seed invariants, fake Redis hit/miss, TTL, invalidation and fallback | Node.js |
| [Vitest integration](tests/integration/backend-workflows.test.ts) | Repeat seed, IDs, manual comment preservation, indexes, selection, pagination, ownership, stale edits, concurrent submission, server expiry, search, discussions and optional live cache checks | Local MongoDB on port 27017. Set `TEST_REDIS_URL` for the live Redis case. |
| [Playwright](tests/e2e/smoke.spec.ts) | Seven Chromium scenarios covering navigation, responsive widths, keyboard search, practice and comments, bookmarks, retry, private results, timer submission, metadata, print and no-JavaScript reading | Successful production build, local MongoDB, available browser and free test port |

```sh
npm run lint
npm run typecheck
npm run test
npm run test:integration
```

Use `npm run test:all` to run both Vitest suites together. To include Redis, first start an isolated service and export its URL in the same terminal.

```powershell
$env:TEST_REDIS_URL = 'redis://127.0.0.1:6379'
npm run test:integration
```

```sh
TEST_REDIS_URL=redis://127.0.0.1:6379 npm run test:integration
```

The integration suite uses a random `neytra_it_` database. [Playwright configuration](playwright.config.ts) seeds a separate `neytra_e2e_` database, starts its own production server on port 3187 and uses [guarded teardown](tests/e2e/teardown.ts). Both suites use local MongoDB regardless of the normal app URI. They require permission to create and remove their temporary databases. They isolate Redis by prefix. Use test services only. The browser suite writes comments and attempts.

```sh
npx playwright install chromium
npm run build
npm run test:e2e
```

With installed Chrome, skip the Chromium download and set `$env:PLAYWRIGHT_CHANNEL = 'chrome'` in PowerShell or `export PLAYWRIGHT_CHANNEL=chrome` in a POSIX shell.

## Verification

The 24 December 2026 checks included a separate clean install from the lockfile. The production build used a simulated Vercel production domain and test credentials. Integration checks used an isolated local MongoDB database.

| Check | Observed result |
| --- | --- |
| `npm run seed:validate` | Passed, zero validation errors and the six counts shown in the seed table |
| `npm run test` | 23 passed across four files, including Vercel origin handling and REST SDK tests with a simulated HTTP endpoint |
| `npm run test:integration` | 7 passed, including repeat seeding in an isolated MongoDB database. 1 live Redis test skipped because `TEST_REDIS_URL` was unset. |
| `npm run typecheck` | Passed locally and with locked dependencies |
| `npm run lint` | The clean install reported five `react-hooks/set-state-in-effect` errors in the frontend and one default-export warning in the ESLint configuration. |
| `npm ci --offline` and `npm run build` | Passed in a clean copy with Next.js 16.5.3 |
| Browser suite and hosted deployment | Unverified for this revision |

For a manual check, repeat the [walkthrough](#project-overview), load a code question and a table chart, inspect private responses for `no-store` and verify the [Redis hit and invalidation sequence](#verify-the-cache-locally). A browser clock simulation tests the client trigger. The integration suite separately forces server-side expiry.

## Deployment

The deployment target in [the repository runbook](docs/DEPLOYMENT.md) is one Vercel Next.js project backed by Atlas and managed Redis. Compose provisions local data services only. No live application URL is recorded here.

### Prepare GitHub and a production build

1. Check the repository state. Confirm the intended branch, owner and visibility. Verify that the project files are tracked and `.env.local` is ignored. Review any untracked application files before submission.
2. In a clean checkout install the lockfile, configure the target origin and service settings, run lint, type checking and the test suites against test services, then build. A local production rehearsal needs a real generated secret even on localhost.
3. Review the complete change before publishing the approved branch. Include `backend`, `frontend`, `lib`, `src`, `public`, `tests`, `docs`, both package manifests, configuration files, Compose, `.gitignore`, `.env.example` and this README. Exclude local environment files, generated output and test traces.

```sh
git status --short
git branch --show-current
git remote get-url origin
git check-ignore .env.local
git ls-files
git diff --cached --stat
```

```sh
npm ci
npm run lint
npm run typecheck
npm run test:all
npm run build
npm run test:e2e
npm run start
```

Use `npm run start` for the local production rehearsal after Playwright exits. Stop it with Ctrl+C. Vercel manages its own runtime.

### Configure the release

1. Provision [Atlas](#atlas) and [managed Redis](#connect-a-service) near the function region. Verify database access from both the release runner and hosting environment. Allocate separate preview and production data, prefixes and secrets.
2. Import the reviewed GitHub repository using [Vercel's Next.js preset](https://vercel.com/docs/frameworks/full-stack/nextjs). Use the repository root, [Node.js 22.x](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), `npm ci`, `npm run build` and the framework's default output. Mongoose, ioredis and Pino are server external packages. The handlers require Node.js.
3. In **Settings → Environment Variables**, select **Production** and import the private `.env.vercel` file if available. Keep it out of Git. For Upstash use its [standard REST token](https://upstash.com/docs/redis/features/restapi) for cache writes and rate limits. Keep [Vercel system variables](https://vercel.com/docs/environment-variables/system-environment-variables) enabled. The app uses `VERCEL_PROJECT_PRODUCTION_URL` for production and `VERCEL_URL` for previews. Set `NEXT_PUBLIC_APP_URL` only to override the origin. Redirect alternate hosts to the chosen domain and redeploy after changes.
4. Back up existing data. In one trusted release job with development dependencies available, inject the intended database, Redis, origin, prefix and secret. Set `NODE_ENV=production` for the scripts after installing dependencies. Run the following once per target, separately from the app build.

```sh
npm run seed:validate
npm run db:indexes
npm run seed
npm run seed:verify
```

5. Verify the preview, then promote the reviewed revision with production-scoped variables. Warm workers reuse connections, while each new worker creates its own pool and Redis client. Budget for concurrent workers, MongoDB topology and monitoring sockets. Watch connection counts, cache availability, errors and provider limits.

### Deployment checklist

- [ ] The GitHub branch contains the complete app and sanitized example. A fresh install, lint, type check, tests and build pass.
- [ ] Atlas network rules, database permissions, Redis TLS, prefix isolation and the exact HTTPS origin are verified.
- [ ] Index creation, seed verification and cache invalidation succeeded against the intended target.
- [ ] On the deployed origin, `/api/v1/health` returns 200 with `healthy` and both services `up`. Check `/api/v1/categories`, `/robots.txt`, `/sitemap.xml` and canonical URLs.
- [ ] Check navigation, search, practice and articles at desktop and phone widths. In a designated QA session, verify a comment, saved answer, refresh, submission, result privacy and cookie flags.
- [ ] Repeat read-only smoke checks after promotion. Retain the previous deployment and compatible variables for rollback. A code rollback cannot undo database writes.

## Technical decisions

| Choice | Reason and trade-off |
| --- | --- |
| App Router and domain modules | Pages and HTTP clients share services and types. Direct server calls avoid a network hop but must perform their own page-level validation and ownership checks. |
| MongoDB references and embedded snapshots | Shared content stays editable while a test remains reproducible. Snapshots consume storage and references need application checks. |
| Server-side validation and scoring | The server validates membership and grades persisted choices. This requires a round trip for each saved edit. |
| Natural-key seed upserts | Stable IDs keep references useful across reruns. Matching records are refreshed, so changes to seed-owned fields can be overwritten. |
| Compound indexes | Filter and sort patterns guide index order. Additional indexes cost storage and write work. |
| Redis namespace versions | One counter invalidates many page variants. Stale keys occupy memory until TTL expiry and failed invalidation can delay freshness. |
| Server Components with targeted client code | Public prompts remain readable without JavaScript. Interactive actions still require hydration. |

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `npm ci` fails or `package.json` is absent | Confirm the branch includes the application, Node is 22.x, npm is ≥10 and the drive has room for dependencies and build output. Check registry access and lockfile consistency. |
| Missing Geist or ESLint cannot import the Next.js preset | Compare `npm ls next react mongoose zod geist eslint-config-next` with the lockfile. Run `npm ci` in a clean checkout and retry. |
| Invalid environment or rejected writes | Compare variable names with `.env.example`. Replace placeholders, check URL schemes and match the browser origin. Shell variables can override local files. Restart or rebuild. |
| MongoDB selection timeout or health 503 | Check the service, explicit database name, URI encoding, credentials and Atlas access list. Run the ping in [MongoDB configuration](#mongodb-configuration). |
| Redis down or cache hits missing | Check `PING`, the REST credential pair or TCP URL, TLS, prefix and `LOG_LEVEL=debug`. Check for empty overrides in `.env.local`. |
| Seed fails or reports duplicate keys | Start with `npm run seed:validate`. Check permissions, existing duplicate natural keys and index conflicts. Back up before correcting existing data. Rerun the seed and verification. |
| Empty directory or old content | Confirm the app and scripts point at the same database. Compare `npm run seed:verify` with the expected counts. Check cache namespace versions or switch to a fresh development prefix. |
| Port in use | Stop the conflicting local service or run `npm run dev -- --port 3001` and adjust `NEXT_PUBLIC_APP_URL`. Integration tests still use MongoDB on 27017. Set `E2E_PORT` for a Playwright conflict. |
| Cannot reopen an attempt | Use the browser and hostname that started it. Clearing cookies or changing the secret breaks ownership. A result request during an active exam returns 409. |
| Type check or production build fails | Run lint and type checking individually. Check the installed packages and production settings. If the test file still reports `value` on an HTML or SVG element, the test needs input-element narrowing before release. Build successfully before starting Playwright. |

## Limitations and future improvements

**Current limits** — Bookmarks, palette position and review flags are device-local. Anonymous attempts have no account recovery or cross-device history. Public practice and tests share questions. Comments default to approved and there is no moderation API. Regex search can become expensive on a large corpus. Memory fallback limits are per worker. The browser suite targets Chromium.

**Possible extensions** — Add optional accounts and synchronized bookmarks, moderation and retention controls, a separate assessment bank, indexed search with measured relevance, and Firefox and WebKit checks. These are future proposals.

**Further reading** — [API notes](docs/API.md), [database notes](docs/DATABASE.md), [cache notes](docs/REDIS.md), [requirements](docs/REQUIREMENTS.md), [historical implementation status](docs/IMPLEMENTATION_STATUS.md) and [interview preparation](docs/INTERVIEW_PREPARATION.md). Earlier notes include planned operations and historical test totals. Use the current route files and [verification table](#verification) for this revision.

## Author and disclaimer

**Sateesh Kumar** · Full Stack Developer

Developed independently as a Full-Stack Developer technical recruitment assignment for **Velhu Global Solution**. NeyTraAcademy is an educational project inspired by [IndiaBIX](https://www.indiabix.com/). It has no affiliation with or endorsement from IndiaBIX. The practice material and sample placement papers are for learning. Fictional samples do not represent official employer assessments.
