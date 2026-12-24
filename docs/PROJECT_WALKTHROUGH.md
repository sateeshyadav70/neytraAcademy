# NeyTraAcademy project walkthrough

Follow a learner through the app. Run the [local setup](../README.md#local-setup) first. Use a disposable database when demonstrating writes.

## 1. Find the entry points

Read `package.json` for the commands and `tsconfig.json` for the path aliases. One Next.js process serves both folders. `src/app/layout.tsx` adds the font, skip link, header, main region and footer. `src/app/page.tsx` renders the home page. Its independent category, topic, test and article reads start together with `Promise.all`.

**Hinglish** — Browser se home page kholo. Pehle layout dekho, phir page ki chaar parallel calls follow karo.

## 2. Open Arithmetic Aptitude

Follow `frontend/components/home/Directory.tsx` to `src/app/practice/[categorySlug]/page.tsx`. The server-only helpers in `frontend/lib/api/catalog.ts` check slugs, translate missing data into a 404 and memoize repeated reads during rendering. Open `backend/modules/category/service.ts` and trace `getCategoryBySlug`.

Read `backend/lib/redis/cache.ts` next. `getOrSet` looks for a versioned value, calls the fetcher on a miss and saves the serialized public result with an expiry. Follow a miss through `backend/lib/database/mongoose.ts` and `backend/modules/category/repository.ts` into MongoDB. Compare the category, topic and question schemas under `backend/modules/*/model.ts`. A topic needs its category ID as well as its slug.

**Hinglish** — Cache hit par saved result milta hai. Miss par repository MongoDB se data laati hai. Database ka connection har click par dobara banane ki zaroorat nahi hoti.

## 3. Answer a question

1. Open Percentage and move to page two. `src/app/practice/[categorySlug]/[topicSlug]/page.tsx` renders the exercise with public fields. Find `PUBLIC_QUESTION_PROJECTION` in `backend/modules/question/repository.ts`.
2. In browser Network tools watch the request when selecting an option. `frontend/components/shared/PracticeWorkspace.tsx` calls `send` in `frontend/lib/api/client.ts`.
3. Open `src/app/api/v1/questions/[id]/check/route.ts`. It delegates to `checkAnswerController` in `backend/modules/question/controller.ts`. Follow the origin, rate, ID and body checks into `questionService.checkAnswer`.
4. The service reads grading fields and validates the chosen option. The controller sends the explanation in the JSON envelope. Click **Try again** and compare an incorrect selection with a correct one.
5. Bookmark the question, reload and reopen it. `frontend/hooks/useBookmarks.ts` uses browser storage. `src/app/topics/[id]/page.tsx` resolves the saved question to its page and fragment using the listing order.

**Hinglish** — Pehli screen par answer key nahi aati. Option choose karne par server check karta hai. Practice mein explanation alag se bhi dekh sakte ho.

## 4. Add a discussion

Open **Discuss**, post a comment, then reply. In `backend/modules/discussion/service.ts` compare `listDiscussions` and `createDiscussion`. The latter checks the question and parent, writes the comment, then advances that question's Redis namespace. Read `repository.ts` for root pagination and reply retrieval. `mapper.ts` builds the tree and excludes anonymous session IDs. React renders message text directly.

**Hinglish** — Naya reply aate hi us question ki cached list ka version badalta hai. Baaki questions ki lists reuse hoti hain.

## 5. Take the quick drill

1. Open `/online-test/arithmetic-aptitude-quick-drill`. Follow `StartTestButton.tsx` through `backend/modules/test/controller.ts` and `testService.startTestAttempt`.
2. Compare fixed and random selection in `backend/modules/test/service.ts`. `attemptService.createAttempt` records the start, expiry, question order and private answer key in one attempt document. Check the signed cookie flags without copying its value.
3. `frontend/components/shared/TestEngine.tsx` restores the attempt and estimates a browser deadline from server time. `frontend/components/test/Countdown.tsx` displays the remaining time. Mark a question, select an answer, wait for **Saved** and reload.
4. Read `frontend/hooks/useExamAnswers.ts`. Each question has a write queue and increasing edit version. Clearing sends `null`. `backend/modules/attempt/repository.ts` checks the owner, active status, deadline and version in the write filter.
5. Submit once. `calculateGrade` in `backend/modules/attempt/service.ts` reads the private snapshot. `finalizeAtomically` compares saved selections before writing the result. A concurrent change requires another read.
6. `src/app/result/[attemptId]/page.tsx` checks the cookie and requests the result. Filter unanswered items in `frontend/components/result/Review.tsx`. A fresh browser context should see **Private results**. The server recognizes an expired attempt on the next relevant request, including a read after a closed tab.

**Hinglish** — Timer browser mein dikhta hai. Final deadline aur marks server decide karta hai. Refresh ke baad saved answers MongoDB se milte hain. Review flags isi browser mein rehte hain.

## 6. Trace search and inspect the evidence

Search for `percentage`. Follow `frontend/components/search/SearchBox.tsx` to `backend/modules/search/service.ts` and `repository.ts`. Compare the normalized cache key with the escaped database expression. Inspect the counts and page slice. Follow a question link to see the exercise scroll to the matching prompt.

For a short interview demo, finish with `/api/v1/health`, `npm run seed:validate`, the [seed report](SEED_REPORT.md) and [test results](FINAL_REPORT.md). The service tests live in `tests/integration/backend-workflows.test.ts` and real browser flows in `tests/e2e/smoke.spec.ts`.

**Hinglish** — Demo mein pehle working flow dikhao, phir usi flow ka code aur repeatable test kholo. Local result ko production traffic ka benchmark mat bolo.
