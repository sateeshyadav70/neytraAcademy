# Coding Assessment

The feature is integrated into the existing Next.js App Router and MongoDB/Mongoose stack. Its page is `/coding-assessment`; instructor management is available on each assessment’s `manage` route.

## Existing identity and instructor access

This repository currently uses a signed anonymous browser session for test attempts. It does not contain a user model, instructor role, JWT login, or Express backend. The feature reuses that signed session to bind a student to one attempt per assessment. Instructor APIs use the dedicated `CODING_ASSESSMENT_ADMIN_TOKEN` until the site has real instructor accounts and roles; keep the token server-side and provide it only to authorized instructors. The dashboard stores the entered token in session storage for that browser tab. Do not treat this deployment token as a replacement for a future user-role system.

## Environment configuration

Copy the following settings into the deployment environment (see `.env.example`):

- `CODING_ASSESSMENT_ADMIN_TOKEN`: unique secret, at least 32 characters.
- `JUDGE0_BASE_URL`: HTTPS base URL for Judge0 CE. The service discovers the configured language IDs from Judge0’s language list.
- `JUDGE0_AUTH_TOKEN`: optional API token if the Judge0 host requires one.
- `JUDGE0_CPU_TIME_SECONDS`, `JUDGE0_WALL_TIME_SECONDS`, `JUDGE0_MEMORY_KB`: server-enforced Judge0 limits, defaulting to 2 seconds CPU, 6 seconds wall time, and 256 MiB.

The camera and face analysis run locally in the browser. No video is uploaded or recorded. The MediaPipe WASM runtime and face model use the public MediaPipe CDN defaults; deployments that need self-hosting should serve those same versioned assets locally and update the URLs in `frontend/components/coding/CodingExam.tsx`.

## Judge0 setup

Provision a separate Judge0 CE service and restrict network access to it. Set `JUDGE0_BASE_URL` to its API origin and add its token when enabled. The application sends code to Judge0’s submissions API with CPU, wall-time, and memory limits and caps returned output. It does not run student code in the Next.js or Node.js process. Judge0 needs to support the requested languages (Python 3, C, C++, Java, JavaScript, TypeScript, C#, Go, Rust, PHP, and Ruby); unsupported language IDs return an execution configuration error. Validate the Judge0 deployment’s own queue, worker and network controls before opening an assessment to a class.

## Storage

Mongoose creates these collections and indexes:

- `codingassessments`: title, description, duration, allowed languages and publish state; status/created-time index.
- `codingquestions`: statement, formatting details, marks, starter code, order and active state; assessment/order index.
- `codingtestcases`: input, expected output, visibility flag and order; question/order index. Student DTOs never include hidden cases.
- `codingassessmentattempts`: session owner, authoritative start/expiry times, status and score; unique assessment/session index prevents duplicate attempts.
- `codingsubmissions`: retained source-code history, language, evaluation summary and resource usage; attempt/history indexes.
- `codingproctoringevents`: event metadata, severity, timestamp and session owner; attempt/time and assessment/time indexes. Webcam frames are not stored.

The current code preserves the existing anonymous-session identity. Student labels in instructor views are pseudonymous session prefixes because there is no user profile to resolve a name from.

## Routes and API

Pages: `/coding-assessment`, `/coding-assessment/[assessmentId]`, `/coding-assessment/[assessmentId]/manage`, and `/coding-assessment/[assessmentId]/attempt/[attemptId]`.

REST handlers are under `/api/v1/coding-assessments`, `/api/v1/coding-questions`, and `/api/v1/proctoring`. Instructor requests use `Authorization: Bearer <CODING_ASSESSMENT_ADMIN_TOKEN>`. Student attempts use the existing signed `prepbix_sid` cookie. APIs validate payloads, same-origin writes, ownership and attempt state, and apply the existing rate limiter. Results export is CSV.

## Install, develop and deploy

1. Use Node.js 22.x, install with `npm install`, and configure MongoDB, the normal site environment, the instructor token, and Judge0 variables.
2. Run `npm run dev`, then open `/coding-assessment`. Open instructor tools with the configured token, create an assessment, add at least one question and test case, and publish it.
3. Run `npm run typecheck`, `npm test`, and `npm run lint` before deployment. Deploy the Next.js app and environment variables using the existing production process; make sure MongoDB is reachable and Judge0 is reachable from the server runtime. No Express service or Socket.IO service is introduced. Instructor live monitoring refreshes with paginated polling.
4. For 30–50 students, provision Judge0 workers to match expected execution concurrency and ensure the existing rate limiter is backed by shared Redis in production. Keep MongoDB indexes enabled and monitor Judge0 queue latency.

Browser proctoring records available signals (tab visibility, focus, fullscreen changes, face count, camera state, copy/paste and context menu). Browsers cannot detect every OS-level app switch or external device, and these signals are evidence for instructor review rather than automatic disqualification.
