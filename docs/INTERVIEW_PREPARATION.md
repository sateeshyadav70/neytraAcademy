# NeyTraAcademy interview preparation

Each answer starts in English and ends with a spoken Hinglish version. Paths are relative to the repository. Start with the [guided walkthrough](PROJECT_WALKTHROUGH.md) for a live demo.

## Architecture and requests

**1. What did you build?**  
A practice site with topic exercises, explanations, discussions and timed mock tests. Open `src/app/page.tsx`.  
*Ek learner topic choose karke practice kar sakta hai aur timed test ke baad apne answers review kar sakta hai.*

**2. Why Next.js App Router?**  
Layouts, server pages and HTTP handlers share a routing tree. See `src/app/layout.tsx` and `src/app/api/v1`.  
*Ek routing system mein UI aur API dono manage ho jaate hain.*

**3. Are frontend and backend separate deployments?**  
They are folders in one application. `tsconfig.json` maps imports and `package.json` has one build.  
*Code alag folders mein hai, deployment ek hai.*

**4. How does the first page load?**  
`Home` starts four independent reads together. Next renders HTML, then React activates interactive components.  
*Server pe data parallel aata hai. Browser mein buttons aur search interactive ho jaate hain.*

**5. Why use Server Components?**  
`frontend/lib/api/catalog.ts` calls services directly. Server rendering avoids a round trip to the app's own HTTP API.  
*Server ke andar service ko seedha call karke extra network request bachti hai.*

**6. Where is a Client Component necessary?**  
`PracticeWorkspace.tsx` handles state, clicks, clipboard access and browser storage through hooks.  
*Jahan click ya browser API chahiye, wahan client component rakha hai.*

**7. Walk through one REST request.**  
`questions/[id]/check/route.ts` delegates to `checkAnswerController`, then `questionService.checkAnswer` reads grading fields through the repository.  
*Route se controller, validation ke baad service, phir database aur JSON response.*

**8. What does a controller own?**  
`backend/modules/discussion/controller.ts` checks the request, parses input, passes a session ID and sends a status code and cookie.  
*Controller HTTP ka kaam sambhalta hai, jaise body padhna aur response bhejna.*

**9. What belongs in a service?**  
Business decisions. `attemptService.saveAnswer` checks ownership, time and question membership.  
*Answer kab accept hoga aur kis user ka hai, ye service decide karti hai.*

**10. Why use repositories?**  
`QuestionRepository.findPaginatedPublic` centralizes the projection, sort and MongoDB filters for reusable reads. Some services still query models directly.  
*Common queries ek jagah hain. Kuch cross-module reads abhi service mein hain.*

**11. Why map documents to DTOs?**  
`mapQuestionToPublicDTO` explicitly picks client fields and converts IDs to strings. Adding a database field should not expose it by accident.  
*Database mein extra information ho sakti hai. Browser ko sirf required fields bhejte hain.*

**12. How are missing pages handled?**  
`found` in `frontend/lib/api/catalog.ts` turns a domain NotFoundError into Next's `notFound()`. Other failures propagate to error boundaries.  
*Slug galat ho to 404, service fail ho to alag error handling hoti hai.*

## MongoDB and seeding

**13. Why MongoDB?**  
`backend/modules/question/model.ts` embeds options and optional code or table data. One read returns a complete exercise.  
*Question ki options aur table ek document mein fit ho jaati hain.*

**14. Why Mongoose?**  
It supplies schemas, validation hooks, references and index declarations. Inspect `questionSchema.pre` and `questionSchema.index`.  
*Schema se data ka shape aur basic rules code mein define hote hain.*

**15. Explain the relationships.**  
Categories contain topics via `categoryId`. Questions use `topicId`. Comments reference a question and optionally a parent. Tests reference a category and attempts reference a test.  
*IDs se category, topic, question aur discussion connect hote hain.*

**16. Does a Mongoose reference enforce integrity?**  
References describe links. `backend/scripts/seed/verify.ts` checks target existence and test eligibility explicitly.  
*Reference declare karne ke baad bhi orphan records check karne padte hain.*

**17. How do you prevent duplicate topics?**  
`backend/modules/topic/model.ts` has a unique index on category ID plus slug. The seeder uses the same compound identity.  
*Ek category mein slug repeat nahi hota. Dusri category mein wahi slug valid ho sakta hai.*

**18. Why index fields together?**  
In `question/model.ts` the list filters by topic and active status, then sorts by ID. A second index supports the difficulty filter.  
*Query jis order mein filter aur sort karti hai uske hisaab se index banaya hai.*

**19. What is the cost of an index?**  
More storage and write work. Check actual usage and query plans before keeping every text index in `backend/modules/*/model.ts`.  
*Read fast ho sakti hai, par har write par index maintain karna padta hai.*

**20. How are connections reused?**  
`connectToDatabase` caches the connection and in-flight promise in `backend/lib/database/mongoose.ts`. Each warm worker can have its own pool.  
*Same worker ke requests connection share karte hain. Naya worker apna pool khol sakta hai.*

**21. Why use lean queries?**  
`question/repository.ts` returns plain objects for read-only listings, saving document hydration. They have no document save method.  
*Listing ke liye plain data kaafi hai. Us par document methods ki zaroorat nahi hai.*

**22. How is pagination stable?**  
`findPaginatedPublic` orders by ID, skips earlier pages and limits results. `countBefore` locates bookmarked questions using that order. Concurrent changes can still shift offsets.  
*Sort fixed hai, lekin new records aane par offset change ho sakta hai.*

**23. How do you generate content?**  
`buildSeedDataset` combines authored files and deterministic factories under `backend/scripts/seed`. `validateSeedDataset` checks keys, links and options before writes.  
*Seed data pehle memory mein banta aur validate hota hai, phir insert hota hai.*

**24. What makes seeding idempotent?**  
`runSeed` upserts by stable keys such as question `seedKey`. Repeating a run updates matching records. Modified timestamps may change.  
*Same seed dobara chalane se naye duplicate documents nahi bante.*

**25. How would you prove it?**  
`tests/integration/backend-workflows.test.ts` compares IDs before and after reseeding and checks a manually inserted reader comment.  
*Count ke saath IDs aur ek extra user comment bhi verify karta hoon.*

**26. How are fixed tests assembled?**  
`backend/scripts/seed/index.ts` orders question keys and takes rounds across configured topic groups until the requested count is reached.  
*Har round mein har selected topic se ek question lene ki koshish hoti hai.*

**27. How does random selection work?**  
`selectQuestionsForTest` restricts active topics to the category and samples questions. A difficulty shortfall can be filled from the same topics. Insufficient overall supply fails.  
*Random selection category ke andar hota hai. Questions kam hon to incomplete test start nahi hota.*

## Caching and search

**28. Why Redis?**  
Category and topic lists are shared reads. `cacheService.getOrSet` can reuse a public result across users and workers.  
*Popular listing ke liye baar-baar MongoDB query bach sakti hai.*

**29. What is cache-aside?**  
In `backend/lib/redis/cache.ts` a hit returns decoded JSON. A miss runs the fetcher and sets the result with an expiry.  
*Pehle Redis check karo. Data missing ho to database se lao aur cache mein rakho.*

**30. What does TTL mean here?**  
`src/lib/constants/index.ts` gives discussions 60 seconds and categories 3,600 seconds. Frequent changes favor shorter lifetimes.  
*TTL batata hai cached value kitni der tak valid rahegi.*

**31. How do you invalidate many pages?**  
`invalidateNamespace` advances the version in their key prefix. Old pages expire naturally. The first increment must move past the default version of one.  
*Version badalte hi agle reads naye keys par jaate hain.*

**32. What changes after posting a reply?**  
`discussionService.createDiscussion` increments `discussionsFor(questionId)` after saving. Other threads keep their versions.  
*Sirf related question ki discussion list refresh hoti hai.*

**33. What happens if invalidation fails?**  
The database write remains. If Redis recovers with an older entry, that value may persist until TTL or another invalidation.  
*Write save ho sakti hai lekin purana cache thodi der tak dikh sakta hai.*

**34. What if Redis is offline?**  
`getRedisClient` uses short timeouts and a cooldown. `getOrSet` can read from MongoDB. Health reports degraded service.  
*Redis down hone par database se data milta hai aur load badh sakta hai.*

**35. What should never enter the public cache?**  
Private attempts, grading keys and session data stay outside shared catalog caches. See `attempt/service.ts` and `question/mapper.ts`.  
*User ki attempt aur private answer key shared cache se alag rehti hain.*

**36. Why hash the query?**  
`searchService.search` normalizes case and spaces and hashes the term to build a bounded key with type, page and limit. This is not encryption.  
*Similar queries ki key same hoti hai aur key ka size predictable rehta hai.*

**37. Does the text index accelerate every search?**  
`search/repository.ts` uses escaped substring matching and counts. Large datasets may require a dedicated search index and cursor pagination.  
*Substring regex ko text index ka automatic benefit nahi milta.*

## Attempts and reliability

**38. How is an anonymous attempt protected?**  
`session.ts` signs a random ID. `assertOwnership` matches the verified ID against the attempt. Losing the cookie loses access.  
*Attempt URL share karne se access nahi milta. Original signed cookie chahiye.*

**39. What cookie settings matter?**  
`attachSessionCookie` uses HttpOnly, SameSite Lax, a root path and Secure in production. The browser needs HTTPS on a hosted site.  
*Client script cookie nahi padh sakti. Hosted site par HTTPS chahiye.*

**40. Why store two snapshots?**  
`createAttempt` separates display fields from grading data. Later content edits cannot change the saved answer key.  
*Exam start ke time question aur checking rules freeze ho jaate hain.*

**41. Can students use practice explanations during an exam?**  
The public practice API intentionally reveals solutions. Both modes share content, so this is a learning app with limited exam integrity.  
*High-stakes exam ke liye alag private question bank chahiye.*

**42. Who controls the clock?**  
`TestEngine.tsx` estimates remaining time from server timestamps and a request midpoint. The server checks `expiresAt` before accepting edits.  
*Browser countdown dikhata hai. Server final deadline check karta hai.*

**43. What if the tab closes?**  
On the next attempt request, `ensureFinalizedIfExpired` can grade the saved selections. There is no scheduled background worker.  
*Tab band rahe to expiry ka result next request par finalize hota hai.*

**44. How does refresh recovery work?**  
`TestEngine` reads saved answers from the API. Local storage keeps the current position and review flags. Unsaved changes can be lost.  
*Saved answers server se aur review flags local storage se aate hain.*

**45. How do you prevent stale writes?**  
`useExamAnswers` queues edits per question. `setAnswerIfActive` rejects older versioned edits. Older clients can omit the version.  
*Fast clicks ke time latest version ko priority milti hai.*

**46. What does clearing an answer do?**  
The browser sends `selectedOptionId: null`. The repository unsets that selection while recording the edit version when supplied.  
*Answer delete hota hai, edit version reh sakta hai taaki purana request use wapas na laaye.*

**47. What happens after a failed save?**  
The UI retains the choice, shows a retry action and prevents normal submission until `flush` succeeds. Expiry counts saved work.  
*Network fail ho to retry karo. Deadline par saved answers hi count hote hain.*

**48. How do you calculate marks?**  
`calculateGrade` adds marks for correct answers, subtracts the configured penalty for mistakes and ignores skipped questions. Two correct at two marks and one wrong at 0.5 give 3.5.  
*Sahi ka plus, galat ka penalty aur skip ka zero hota hai.*

**49. How do percentage and accuracy differ?**  
Percentage uses marks over total possible marks with a zero floor. `mapAttemptToResultDTO` calculates accuracy from correct over attempted questions.  
*Accuracy sirf attempt kiye questions par hai. Percentage total marks par hai.*

**50. How is double submission handled?**  
`finalizeAtomically` updates an in-progress record matching the owner and answers. A competing submit rereads the finalized result.  
*Pehli successful update result save karti hai. Duplicate request wahi result padhti hai.*

**51. What if a save races with submission?**  
A changed answer set fails the finalization filter. `finalizeAttemptInternal` rereads the record and recalculates if still active.  
*Grading ke dauran answer badla to latest data se marks dobara calculate hote hain.*

## Security, frontend and operations

**52. How do you handle invalid requests?**  
`readJsonBody` bounds incoming JSON. Zod checks IDs, option lengths and list bounds. `jsonError` includes a request ID.  
*Pehle body size aur format check hote hain. Error trace karne ke liye request ID milti hai.*

**53. How is abuse limited?**  
`enforceRateLimit` uses a per-IP and action counter with expiry and a bounded local fallback. Shared enforcement depends on Redis and trusted proxy headers.  
*Redis se workers ka common limit banta hai. Fallback har worker ka alag hai.*

**54. How do you display user comments safely?**  
`DiscussionThread.tsx` renders strings as React text. The browser test confirms that literal formatting tags remain text. Content moderation is separate.  
*HTML jaisa message bhi plain text dikhta hai. Spam moderation alag kaam hai.*

**55. What is Lenis doing?**  
`SmoothScrollProvider.tsx` manages optional smooth scrolling and cleanup. The exam and reduced-motion paths avoid smooth scrolling.  
*Normal browsing smooth ho sakti hai, exam ke waqt direct scrolling milti hai.*

**56. Where is Motion useful?**  
`PracticeWorkspace.tsx` animates feedback. `Performance.tsx` animates the result distribution. Keep frequent animations small and respect reduced motion.  
*Animation feedback dikhati hai. Essential reading animation par depend nahi karti.*

**57. Why Intersection Observer?**  
`useIntersectionReveal.ts` detects visibility without a continuous scroll handler, disconnects on cleanup and provides a fallback.  
*Element screen ke paas aaye tab extra UI ka kaam hota hai.*

**58. What is a priority hint?**  
`src/app/page.tsx` gives the hero image `fetchPriority="high"`. The browser decides scheduling. Fixed dimensions reserve space.  
*Browser ko important image ka signal dete hain. Width aur height se layout stable rehta hai.*

**59. How do you control initial JavaScript?**  
Server pages keep queries out of the browser. `PracticeWorkspace` dynamically imports the discussion and `ChartToggle` loads the optional chart.  
*User jab feature kholta hai tab extra code load ho sakta hai.*

**60. How would you deploy this?**  
Use the root Next project on Vercel with Node functions, MongoDB Atlas and a TLS Redis endpoint. Follow [deployment steps](DEPLOYMENT.md).  
*Vercel par app, Atlas par data aur managed Redis par cache rakhenge.*

**61. How would you scale it?**  
Measure p95 latency and pool usage first. Tune the worker pool budget, constrain expensive search, and coalesce popular simultaneous cache misses.  
*Pehle bottleneck measure karo. Phir query, connection ya cache ke hisaab se change karo.*

**62. Which tests would you show in an interview?**  
Show a pure grading test, the concurrent submit integration test and a failed browser save followed by retry. Each catches a different kind of defect.  
*Unit mein formula, integration mein database race aur browser mein user recovery dikhaunga.*

**63. What are the biggest trade-offs?**  
Anonymous access is simple but depends on one browser. Snapshots cost space. Short cache lifetimes limit stale data but increase reads.  
*Simple login-free flow ke badle cross-device recovery nahi milti. Snapshot aur cache ki storage cost bhi hai.*
