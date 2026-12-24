# NeyTraAcademy implementation status

Updated 24 December 2026. NeyTraAcademy is an independent educational demo in the existing Next.js App Router project. The MongoDB database, seeder, Redis service and versioned REST API remain shared by pages and interactive features.

## Project folders

Open `frontend/` for interface components, hooks, data helpers and styles. Open `backend/` for server modules, database and cache access, security, configuration and seed scripts. Next.js discovers the page routes and REST endpoints in `src/app/`. Shared types and utilities stay in `src/types/` and `src/lib/`.

Run `npm run dev`, `npm run build`, tests and seed commands from the project root, which contains the shared package manifest and environment files.

## Public routes

| Routes | Behavior |
| --- | --- |
| `/`, `/practice` | Server-rendered categories, topic links, actual counts, timed test picks, article links, placement resources and FAQ. |
| `/practice/[categorySlug]` | Topic counts, learning instructions, related categories and online tests. |
| `/practice/[categorySlug]/[topicSlug]` | Five questions per exercise, difficulty filter, page query, formula reference, answer checking, explanation, retry, share, bookmarks, threaded comments and a printable current exercise. Invalid slugs use the custom 404. |
| `/online-test`, `/online-test/[testSlug]` | Category filters, pages of fixed and random tests, actual duration and marking rules, instructions and attempt creation. |
| `/search`, `/bookmarks` | Debounced suggestions with arrow keys, Enter and Escape, paged results and device-local saved questions. The existing bookmark key is preserved. |
| `/articles`, `/interview`, `/technical-interview`, `/group-discussion`, `/placement-papers`, `/current-affairs`, `/general-knowledge` | Article lists and individual `/[slug]` readers. Each section checks the article type. Fictional samples carry a label. |

Older category, topic ID, test and attempt routes remain available via redirects. The topic ID route also resolves a question ID to its current exercise in the same deterministic order as the listing. Question fragments work from search, bookmarks and copied links.

## Private routes

- `/attempt/[attemptId]` loads the active snapshot from the API with the signed session cookie. The countdown uses server time and expiry against a monotonic browser clock. The palette remembers position, visits and review flags in local storage per attempt.
- Answers are optimistic while saving. A per-question queue and optional increasing PATCH version protect newer selections, including clears. The browser flags failures, supports retry, warns on leaving with pending work and waits for saves before manual confirmation completes. Expiry submits saved answers. Server finalization compares the answers being scored with the persisted state.
- `/result/[attemptId]` verifies the same session on the server. Active attempts resume, expired attempts show the automatic submission notice and finalized results include scores, timing, accuracy, a breakdown, filters and explanations. Neither the active attempt nor practice listings receive grading fields.
- Both routes are dynamic and marked noindex. The API has private, no-store headers on attempt routes. No attempt is saved in Redis. See [API notes](API.md) for the additive contract changes.

## Shared UI and accessibility

- The layout includes a skip link, named navigation, menu disclosures, a global search combobox, bookmarks, footer, back-to-top control, error boundary and 404. Public pages preserve readable HTML without JavaScript. Private routes use loading skeletons.
- Category cards, breadcrumbs, pagination, sidebars, test facts, prompt, radio choices, code blocks, data tables, article lists, reader, comments, chart and review components are reused. The question model supplies plain text, code and structured tables. A chart can be generated from nonnegative numeric table columns. No standalone diagram assets are present in the dataset.
- Native radio groups, visible focus, live feedback, keyboard suggestions, a modal dialog, text status labels and reduced-motion preferences support accessible interaction. Comments and article text render through React without injecting HTML. Long code blocks and tables scroll inside their own containers.
- The practice print stylesheet hides interaction controls, explanations, answer colors, navigation and sidebars. Print or save the current exercise as PDF from the browser.

## Performance

- Public Server Components call existing services directly. React request memoization shares reads between metadata and pages. Service-level Redis invalidation remains authoritative. Independent reads run concurrently. Search fetches only the current slice after counting matches and does not include answer fields.
- The reusable Intersection Observer hook stops observing after entry, disconnects on cleanup and falls back when unavailable. Discussion panels and optional numeric charts load on demand near the viewport. The result visualization loads separately with space reserved. Category text stays in the server HTML during Motion entrances. Dense lists disable speculative link prefetch.
- The original homepage study illustration uses Next Image with intrinsic dimensions, eager loading and high fetch priority. SVG stays vector. There are no other content images in the seed that need loading. Suggestions and discussion reads use low request priority. A locally bundled Geist variable font uses next/font, avoiding build-time calls to a font provider.
- The [Lenis integration](https://github.com/darkroomengineering/lenis#setup) uses automatic animation frames and cleanup, handles route changes and skips exams, coarse pointers, reduced motion and nested scrolling regions. Keyboard and fragment navigation use browser behavior. Motion covers menu, disclosure, feedback, modal, card and result transitions.
- Public content has canonical and Open Graph metadata. The sitemap resolves published articles, categories, topics and tests. Robots rules exclude private and API routes.

## Verification

The existing local seed passed `npm run seed:verify` before interactive testing with 10 categories, 55 topics, 570 questions, 22 tests, 32 articles and 60 discussion records. Development testing used `npm run dev` and Playwright with installed Chrome. A comment and reply were posted to the local demo during testing. Browser test attempts also persist in the demo database.

The MongoDB integration suite runs against a separate test database. Redis was unavailable at 127.0.0.1:6379. The live Redis portion exited early. The app used its MongoDB fallback. Fake-client tests cover cache behavior, including invalidation on the first write.

To rerun the browser suite after a production build, set `PLAYWRIGHT_CHANNEL=chrome` if using installed Chrome and run `npm run test:e2e`. The default browser suite reads discussions. Setting `E2E_POST_COMMENTS=1` also writes a comment and reply. The automated expiry check advances the browser clock and uses a real submit request. Integration tests separately force server-side expiry. Browser checks cover Chromium desktop viewports, not physical devices or other browser engines.

## Design references

The [IndiaBIX directory](https://www.indiabix.com/), [practice navigation](https://www.indiabix.com/aptitude/problems-on-trains/), [online test workflow](https://www.indiabix.com/online-test/aptitude-test/1) and [interview index](https://www.indiabix.com/hr-interview/questions-and-answers/) informed the organization of topics and review steps. NeyTraAcademy uses its own green book mark, study illustration, layouts and existing local educational records.

## Latest checks

| Check | Outcome |
| --- | --- |
| `npm run lint` | Passed without warnings |
| `npm run typecheck` | Passed |
| `npm run test` | 14 of 14 unit tests passed |
| `npm run test:integration` | 6 tests reported passed. The live Redis test returned early after checking service availability. |
| `npm run build` | Passed in production mode with Next.js 15.5.12 |
| `npm run test:e2e` | All six Playwright tests passed in installed Chrome against the production build. |
| Public sitemap audit | All 129 URLs returned HTTP 200 with a page heading. No public HTML contained `correctOptionId` or `gradingSnapshot`. |

The Chrome suite checked page width at 320, 375, 425, 768, 1024, 1280, 1440 and 1920 CSS pixels for the home directory, practice including table, chart and code content, search, online test list, exam and result review. It found no document-level horizontal overflow. Desktop and mobile screenshots were also reviewed for home and practice.

Browser flows covered topic navigation, answers, retry, explanation, discussion loading, saving and reopening a question on page two, bookmark removal, the mobile menu, keyboard search, article navigation, timer changes, save errors and retry, refresh, review flags, clearing and changing answers, submission while a save was pending, result filtering, another browser without the original cookie, automatic submission, reduced motion, print CSS, sitemap, canonical URLs and 404 rendering. Public category links and practice questions were visible with JavaScript disabled. The site still needs JavaScript for interactive grading, comments, bookmarks and exams.
