# Database Design (MongoDB & Mongoose) — NeyTraAcademy

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    CATEGORY ||--o{ TOPIC : contains
    CATEGORY ||--o{ TEST : scopes
    TOPIC ||--o{ QUESTION : groups
    TEST }o--o{ QUESTION : "references (fixed) or selects (random)"
    TEST ||--o{ TEST_ATTEMPT : spawns
    QUESTION ||--o{ DISCUSSION : has
    DISCUSSION ||--o{ DISCUSSION : "replies to (parentId)"

    CATEGORY {
        ObjectId _id PK
        string name
        string slug UK
        string description
        string icon
        number displayOrder
        boolean isActive
        date createdAt
        date updatedAt
    }

    TOPIC {
        ObjectId _id PK
        ObjectId categoryId FK
        string name
        string slug
        string description
        array formulas
        string instructions
        number displayOrder
        boolean isActive
        date createdAt
        date updatedAt
    }

    QUESTION {
        ObjectId _id PK
        ObjectId topicId FK
        string seedKey UK
        string questionText
        enum questionType
        array options
        string correctOptionId
        string explanation
        enum difficulty
        array tags
        object codeSnippet
        object tableData
        boolean isActive
        date createdAt
        date updatedAt
    }

    TEST {
        ObjectId _id PK
        string title
        string slug UK
        ObjectId categoryId FK
        string description
        enum selectionMode
        array questionIds
        object selectionRules
        number durationSeconds
        array instructions
        number totalMarks
        number marksPerQuestion
        number negativeMarking
        boolean isActive
        date createdAt
        date updatedAt
    }

    TEST_ATTEMPT {
        ObjectId _id PK
        string anonymousSessionId
        ObjectId testId FK
        array questionsSnapshot
        array gradingSnapshot
        map selectedAnswers
        map answerVersions
        date startedAt
        date expiresAt
        date submittedAt
        enum status
        number correctCount
        number incorrectCount
        number unansweredCount
        number score
        number percentage
        number timeTakenSeconds
        date createdAt
        date updatedAt
    }

    DISCUSSION {
        ObjectId _id PK
        ObjectId questionId FK
        string anonymousSessionId
        string displayName
        string message
        ObjectId parentId FK
        enum status
        date createdAt
        date updatedAt
    }

    ARTICLE {
        ObjectId _id PK
        string title
        string slug UK
        enum type
        string description
        string content
        array tags
        date publishedAt
        string sourceUrl
        boolean isFictionalSample
        boolean isPublished
        date createdAt
        date updatedAt
    }
```

---

## 2. Schema Invariants & Validation

- **Question (`options` & `correctOptionId`)**:
  - `options`: minimum 2 items (`true_false` has 2, MCQs typically 4), unique option `id` values, non-empty `text`.
  - Schema pre-validate invariant verifies `options.filter(o => o.id === correctOptionId).length === 1`.
- **TestAttempt (`gradingSnapshot`)**:
  - Stores a private immutable copy of `{ questionId, correctOptionId, explanation, optionIds }` at attempt creation time so future question edits never retroactively alter past test results.
  - `questionsSnapshot` stores the exact ordered public view (`questionId`, `questionText`, `questionType`, `options`, `codeSnippet`, `tableData`, `difficulty`, `order`).
- **Discussion (`parentId`)**:
  - Optional reference to a parent discussion in the same question thread. Self-references are disallowed.

---

## 3. Index Strategy & Query Justification

| Collection | Index Definition | Type | Query Pattern Served |
|---|---|---|---|
| `categories` | `{ slug: 1 }` | Unique | `GET /categories/:slug`, seeding upsert |
| `categories` | `{ isActive: 1, displayOrder: 1 }` | Compound | `GET /categories` sorted listing |
| `topics` | `{ categoryId: 1, slug: 1 }` | Unique Compound | Prevent duplicate topic slugs per category; category topic lookup |
| `topics` | `{ categoryId: 1, isActive: 1, displayOrder: 1 }` | Compound | `GET /topics?category=:slug` |
| `topics` | `{ name: "text", description: "text" }` | Text | Search endpoint |
| `questions` | `{ seedKey: 1 }` | Unique | Idempotent seeder `bulkWrite` upsert |
| `questions` | `{ topicId: 1, isActive: 1, _id: 1 }` | Compound | Deterministic paginated topic questions (`GET /questions?topicId=...`) |
| `questions` | `{ topicId: 1, isActive: 1, difficulty: 1, _id: 1 }` | Compound | Filtered practice questions |
| `questions` | `{ questionText: "text", tags: "text" }` | Text | Global search across questions |
| `tests` | `{ slug: 1 }` | Unique | `GET /tests/:slug`, `POST /tests/:slug/start`, seeding |
| `tests` | `{ categoryId: 1, isActive: 1, createdAt: -1 }` | Compound | `GET /tests?category=:slug` |
| `tests` | `{ title: "text", description: "text" }` | Text | Global search across tests |
| `testattempts` | `{ anonymousSessionId: 1, createdAt: -1 }` | Compound | User attempt history & ownership lookup |
| `testattempts` | `{ status: 1, expiresAt: 1 }` | Compound | Monitoring/querying expired active attempts |
| `discussions` | `{ questionId: 1, status: 1, createdAt: -1 }` | Compound | `GET /questions/:id/discussions` |
| `articles` | `{ slug: 1 }` | Unique | `GET /articles/:slug`, seeding |
| `articles` | `{ type: 1, isPublished: 1, publishedAt: -1 }` | Compound | `GET /articles?type=:type&page=1` |
| `articles` | `{ title: "text", description: "text", tags: "text" }` | Text | Global search across articles |

---

## 4. Index Management Command

Run `npm run db:indexes` (`backend/scripts/db-indexes.ts`) to synchronize and inspect all declared Mongoose indexes safely without dropping user data.
