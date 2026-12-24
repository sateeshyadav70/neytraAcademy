# Deployment runbook

Target one Next.js project on Vercel with MongoDB Atlas and a Redis-compatible TCP endpoint. This is a configuration review and local rehearsal. No repository push, cloud resource, public deployment or production smoke test was performed.

## 1. Prepare GitHub

1. From the repository root run `git status --short`, `git branch --show-current` and `git remote get-url origin`. The configured [origin](https://github.com/sateeshyadav70/neytraAcademy) identifies the intended project. Confirm ownership, visibility and branch permissions before publishing.
2. At review start only README was tracked. Include `src`, `frontend`, `backend`, `public`, `tests`, `docs`, the manifests, configs, Compose file, `.gitignore`, `.env.example` and README in the reviewed change. Check `git check-ignore .env.local`. Keep real environment files, logs, dependencies, test traces and build outputs out of the commit.
3. Review `git diff --cached --stat` and `git diff --cached` after staging an explicit allowlist. Run the checks in [README](../README.md#verification). Once publication is authorized, commit and push the reviewed branch, then review the GitHub file tree before importing it. No GitHub credentials belong in a remote URL.

## 2. Provision Atlas

1. Create an Atlas project and cluster near the Vercel function region. Use separate databases for preview and production. Pick an explicit database name in each URI.
2. Create a database user scoped to the app database. Grant the release job the index and seed permissions it needs. Keep runtime and maintenance credentials separate where practical.
3. Restrict network access to approved function egress and the trusted release runner. Follow the [Atlas IP access list guide](https://www.mongodb.com/docs/atlas/security/ip-access-list/). Verify actual outbound addresses or use a supported static-egress or private connectivity plan before rollout. An unrestricted allowlist is a release risk.
4. In Connect → Drivers copy the SRV string into `MONGODB_URI`, encoding credentials as URL components and preserving TLS. Confirm the selected database before running any scripts.
5. Check the connection budget. `backend/lib/database/mongoose.ts` reuses the pending connection and warm pool, with up to 10 pooled connections per server per worker and zero minimum. Monitor peak instances, topology and monitoring sockets. See [Atlas guidance on reusing connections](https://www.mongodb.com/docs/atlas/manage-connections-aws-lambda/). Production workers leave index creation to the release step.

## 3. Provision Redis

1. Choose a database near the function region. Use separate instances for sensitive environments. Each app/database pair needs its own `REDIS_KEY_PREFIX`, for example `neytra_prod_1`. Use only letters, digits, underscores and hyphens, up to 32 characters.
2. In Upstash or a compatible provider obtain the **TLS Redis connection URL**. Use `rediss://default:<encoded-password>@<host>:<port>` as `REDIS_URL`. The ioredis client uses the Redis protocol. An HTTP REST token and REST URL cannot substitute for this value. See [Upstash client connections](https://upstash.com/docs/redis/howto/connect-client).
3. Confirm the provider supports PING, GET, SET with EX, INCR, DEL, TTL and MULTI/EXEC with EXPIRE NX. Test the actual service in preview and check the command quota. Ensure namespace counters survive eviction. Use a separate development instance for tests. Never run local integration tests with production Redis.
4. Verify both the health response and an actual rate-limited write in preview. Rate limits fall back to per-process memory if a transaction fails. Public reads fall back to MongoDB, which increases load. A missed invalidation can leave stale reads until expiry.

## 4. Configure Vercel

1. After permission to publish and deploy, import the reviewed GitHub project. Use the repository root, Next.js preset, `npm ci`, `npm run build` and the default framework output. The frontend and REST handlers ship together. No persistent custom server or Edge database driver is required. See [Vercel's Next.js guide](https://vercel.com/docs/frameworks/full-stack/nextjs).
2. Choose Node.js **22.x** consistently with `package.json`. Confirm runtime availability in [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). The code uses Node crypto, Mongoose, ioredis and Pino. Place functions near both data services and verify connection reuse under concurrency.
3. Use the [environment table](../README.md#environment) and [Vercel environment scopes](https://vercel.com/docs/environment-variables). Set `MONGODB_URI`, `REDIS_URL`, `REDIS_KEY_PREFIX`, `SESSION_SECRET` and `NEXT_PUBLIC_APP_URL` for each environment. Use a different secret per environment. Generate a random value with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` in a private terminal. Save it in a secret manager. Never use the example placeholder. Rotating it invalidates all existing anonymous sessions.
4. Set `NEXT_PUBLIC_APP_URL` to the exact final HTTPS origin without a path, query or trailing slash. Use a stable preview hostname with its own matching value. Redirect other hosts to that origin. Browser writes validate Origin. Canonicals and sitemap depend on this URL. Rebuild after changing it. Never prefix secrets with `NEXT_PUBLIC_`. Let Next and Vercel set `NODE_ENV`.
5. Choose log level and request budgets. Have the proxy overwrite forwarded IP headers, review retention for discussion and attempt records, and configure monitoring before opening public access. Check the release-specific versions against the [Next.js 16 migration guide](https://nextjs.org/docs/app/guides/upgrading/version-16) and [Mongoose 9 migration guide](https://mongoosejs.com/docs/migrating_to_9.html).

## 5. Seed from a trusted release environment

Use a clean checkout with development dependencies installed for tsx and dotenv. Set explicit target variables through the runner's secret store. Prevent accidental local defaults. Check credentials and target privately, take a backup, and run a single release job.

```sh
npm ci
npm run seed:validate
npm run db:indexes
npm run seed
npm run seed:verify
```

Indexes are created without dropping existing indexes. Duplicate legacy keys can block creation. Investigate and back up data before resolving a conflict. Seed upserts restore seed-owned fields. Do not run the seed in the build, on each request or concurrently in multiple previews. Compare the [seed report](SEED_REPORT.md) with target counts and inspect extra user records separately. Confirm Redis was available for invalidation, or change to a fresh namespace prefix and redeploy.

## 6. Smoke test and release gates

- Start with a preview. Replace the placeholder with its real HTTPS hostname. Use `curl -i https://<preview-host>/api/v1/health`. Expect HTTP 200, overall healthy and both services up. Degraded Redis also returns 200. Read the JSON. A primary database failure returns 503.
- Open home, practice, a code example, a chart, search and an article. Inspect canonical links, robots and sitemap for the correct hostname. Use a phone width and keyboard navigation.
- With a disposable preview session, post a comment, reload a saved answer, submit a quick drill and open the result URL in a private window. Confirm the second browser has no access. Inspect Secure, HttpOnly and SameSite=Lax on the original cookie and private, no-store on API responses.
- Check requests for errors, watch Atlas connection counts and Redis latency, and confirm logs omit credentials and cookie values. Test fallback only on an isolated preview. Custom domain, TLS, egress, real provider quotas and serverless cold starts require hosted evidence.
- Once the preview passes and production deployment has approval, promote the reviewed revision with production-scoped variables. Repeat read-only smoke checks and use a designated QA session for approved writes. If errors rise, restore the last known-good deployment and its compatible variable set. A deployment rollback does not undo database writes. Restore from backup or apply a reviewed correction if data changed.

See [final results and release limits](FINAL_REPORT.md) for what was actually exercised.
