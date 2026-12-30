import { connectToDatabase } from "@/lib/database/mongoose";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import {
  CodingAssessmentAttemptModel,
  CodingAssessmentModel,
  CodingQuestionModel,
  CodingTestCaseModel,
  CodeSubmissionModel,
  ProctoringEventModel,
} from "./model";
import { executeCode, type JudgeResult } from "./judge0";
import type {
  AssessmentDocument,
  AssessmentStatus,
  CodingLanguage,
  CodingQuestionDocument,
  ProctorSeverity,
  SubmissionStatus,
} from "./types";

// Kept as a local structural type so route controllers can stay independent of Mongoose documents.
type AssessmentInput = {
  title?: string;
  description?: string;
  durationMinutes?: number;
  supportedLanguages?: CodingLanguage[];
};
type QuestionInput = {
  title?: string;
  statement?: string;
  difficulty?: "easy" | "medium" | "hard";
  inputFormat?: string;
  outputFormat?: string;
  constraints?: string;
  sampleInput?: string;
  sampleOutput?: string;
  marks?: number;
  starterCode?: Partial<Record<CodingLanguage, string>>;
  testCases?: { input: string; expectedOutput: string; isHidden: boolean }[];
};
const objectId = (value: unknown) => String(value);
const assessmentDto = (doc: AssessmentDocument, questionCount: number, maxScore: number, admin: boolean) => ({
  id: objectId(doc._id),
  title: doc.title,
  description: doc.description,
  durationSeconds: doc.durationSeconds,
  supportedLanguages: doc.supportedLanguages,
  questionCount,
  maxScore,
  ...(admin ? { status: doc.status } : {}),
  createdAt: doc.createdAt.toISOString(),
  updatedAt: doc.updatedAt.toISOString(),
});

function questionDto(question: CodingQuestionDocument) {
  return {
    id: objectId(question._id),
    title: question.title,
    statement: question.statement,
    difficulty: question.difficulty,
    inputFormat: question.inputFormat,
    outputFormat: question.outputFormat,
    constraints: question.constraints,
    sampleInput: question.sampleInput,
    sampleOutput: question.sampleOutput,
    marks: question.marks,
    order: question.order,
    starterCode: question.starterCode,
  };
}

async function findAssessment(id: string, includeArchived = false) {
  await connectToDatabase();
  const assessment = await CodingAssessmentModel.findById(id).lean<AssessmentDocument | null>();
  if (!assessment || (!includeArchived && assessment.status === "archived")) {
    throw new NotFoundError("Coding assessment was not found");
  }
  return assessment;
}

async function questionStats(assessmentId: string) {
  const questions = await CodingQuestionModel.find({ assessmentId, isActive: true })
    .sort({ order: 1, createdAt: 1 })
    .lean<CodingQuestionDocument[]>();
  return {
    questions,
    maxScore: questions.reduce((total, question) => total + question.marks, 0),
  };
}

async function ownedAttempt(attemptId: string, sessionId: string, allowFinished = false) {
  await connectToDatabase();
  const attempt = await CodingAssessmentAttemptModel.findById(attemptId).lean();
  if (!attempt) throw new NotFoundError("Assessment attempt was not found");
  if (attempt.studentSessionId !== sessionId) {
    throw new ForbiddenError("This assessment attempt belongs to another student session");
  }
  if (attempt.status === "in_progress" && attempt.expiresAt <= new Date()) {
    await CodingAssessmentAttemptModel.updateOne(
      { _id: attempt._id, status: "in_progress" },
      { $set: { status: "timed_out", submittedAt: new Date() } },
    );
    attempt.status = "timed_out";
  }
  if (!allowFinished && attempt.status !== "in_progress") {
    throw new ConflictError("This assessment attempt is already finished");
  }
  return attempt;
}

function publicExecution(result: JudgeResult) {
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    compileOutput: result.compileOutput,
    timeMs: result.timeMs,
    memoryKb: result.memoryKb,
  };
}

function normalizeOutput(value: string) {
  return value.replace(/\r\n/g, "\n").trim();
}

async function evaluateCase(input: {
  questionId: string;
  assessmentId: string;
  attemptId: string;
  studentSessionId: string;
  language: CodingLanguage;
  sourceCode: string;
  question: CodingQuestionDocument;
  testCases: { _id: unknown; input: string; expectedOutput: string; isHidden: boolean }[];
}) {
  let passed = 0;
  let executionTimeMs = 0;
  let memoryKb = 0;
  let compileOutput = "";
  let publicOutput = "";
  let failureStatus: SubmissionStatus | undefined;
  for (const testCase of input.testCases) {
    const result = await executeCode({
      language: input.language,
      sourceCode: input.sourceCode,
      stdin: testCase.input,
    });
    executionTimeMs = Math.max(executionTimeMs, result.timeMs ?? 0);
    memoryKb = Math.max(memoryKb, result.memoryKb ?? 0);
    if (!testCase.isHidden) publicOutput = result.stdout;
    if (result.compileOutput) compileOutput = result.compileOutput;
    if (result.status !== "accepted") {
      failureStatus ??= result.status;
      if (result.status !== "wrong_answer") break;
      continue;
    }
    if (normalizeOutput(result.stdout) === normalizeOutput(testCase.expectedOutput)) {
      passed += 1;
    } else {
      failureStatus ??= "wrong_answer";
    }
  }
  const total = input.testCases.length;
  const status: SubmissionStatus = passed === total ? "accepted" : failureStatus ?? "wrong_answer";
  const awardedMarks = total ? Math.floor((input.question.marks * passed) / total) : 0;
  const saved = await CodeSubmissionModel.create({
    assessmentId: input.assessmentId,
    attemptId: input.attemptId,
    questionId: input.questionId,
    studentSessionId: input.studentSessionId,
    language: input.language,
    sourceCode: input.sourceCode,
    status,
    passedTestCases: passed,
    totalTestCases: total,
    awardedMarks,
    executionTimeMs: executionTimeMs || undefined,
    memoryKb: memoryKb || undefined,
    publicOutput: publicOutput.slice(0, 64000),
    compileOutput: compileOutput.slice(0, 64000),
  });
  const latest = await CodeSubmissionModel.find({ attemptId: input.attemptId })
    .sort({ createdAt: -1 })
    .select("questionId awardedMarks")
    .lean();
  const bestByQuestion = new Map<string, number>();
  for (const submission of latest) {
    const questionId = objectId(submission.questionId);
    if (!bestByQuestion.has(questionId)) bestByQuestion.set(questionId, submission.awardedMarks);
  }
  const score = [...bestByQuestion.values()].reduce((sum, value) => sum + value, 0);
  await CodingAssessmentAttemptModel.updateOne(
    { _id: input.attemptId, status: "in_progress" },
    { $set: { score } },
  );
  return {
    id: objectId(saved._id),
    status,
    passedTestCases: passed,
    totalTestCases: total,
    awardedMarks,
    maxMarks: input.question.marks,
    executionTimeMs: executionTimeMs || undefined,
    memoryKb: memoryKb || undefined,
    stdout: publicOutput.slice(0, 64000),
    compileOutput: compileOutput.slice(0, 64000),
  };
}

export const codingAssessmentService = {
  async list(input: { admin: boolean; page: number; limit: number }) {
    await connectToDatabase();
    const filter = input.admin
      ? { status: { $ne: "archived" as AssessmentStatus } }
      : { status: "published" as AssessmentStatus };
    const [docs, total] = await Promise.all([
      CodingAssessmentModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((input.page - 1) * input.limit)
        .limit(input.limit)
        .lean<AssessmentDocument[]>(),
      CodingAssessmentModel.countDocuments(filter),
    ]);
    const items = await Promise.all(docs.map(async (doc) => {
      const { questions, maxScore } = await questionStats(objectId(doc._id));
      return assessmentDto(doc, questions.length, maxScore, input.admin);
    }));
    return {
      items,
      meta: { page: input.page, limit: input.limit, total, totalPages: Math.ceil(total / input.limit) },
    };
  },

  async get(id: string, admin = false) {
    const assessment = await findAssessment(id, admin);
    if (!admin && assessment.status !== "published") throw new NotFoundError("Coding assessment was not found");
    const { questions, maxScore } = await questionStats(id);
    const dto = assessmentDto(assessment, questions.length, maxScore, admin);
    const questionItems = await Promise.all(questions.map(async (question) => ({
      ...questionDto(question),
      ...(admin ? { testCases: await awaitTestCases(question._id) } : {}),
    })));
    return {
      ...dto,
      questions: questionItems,
    };
  },

  async create(input: AssessmentInput, createdBy: string) {
    await connectToDatabase();
    const doc = await CodingAssessmentModel.create({
      title: input.title,
      description: input.description ?? "",
      durationSeconds: (input.durationMinutes ?? 30) * 60,
      supportedLanguages: input.supportedLanguages,
      status: "draft",
      createdBy,
    });
    return this.get(objectId(doc._id), true);
  },

  async update(id: string, input: AssessmentInput) {
    const assessment = await findAssessment(id, true);
    if (assessment.status === "archived") throw new ConflictError("Archived assessments cannot be edited");
    const update: Record<string, unknown> = { ...input };
    if (input.durationMinutes !== undefined) {
      update.durationSeconds = input.durationMinutes * 60;
      delete update.durationMinutes;
    }
    await CodingAssessmentModel.updateOne({ _id: id }, { $set: update });
    return this.get(id, true);
  },

  async setStatus(id: string, status: AssessmentStatus) {
    const assessment = await findAssessment(id, true);
    if (status === "published") {
      const { questions } = await questionStats(id);
      if (!questions.length) throw new ValidationError("Add at least one coding question before publishing");
      const count = await CodingTestCaseModel.countDocuments({ assessmentId: id });
      if (!count) throw new ValidationError("Add test cases before publishing");
    }
    await CodingAssessmentModel.updateOne({ _id: assessment._id }, { $set: { status } });
    return this.get(id, true);
  },

  async archive(id: string) {
    await findAssessment(id, true);
    await CodingAssessmentModel.updateOne({ _id: id }, { $set: { status: "archived" } });
    return { id, archived: true };
  },

  async addQuestion(assessmentId: string, input: QuestionInput) {
    const assessment = await findAssessment(assessmentId, true);
    if (assessment.status !== "draft") throw new ConflictError("Unpublish an assessment before editing its questions");
    const order = await CodingQuestionModel.countDocuments({ assessmentId, isActive: true });
    const question = await CodingQuestionModel.create({
      assessmentId,
      title: input.title,
      statement: input.statement,
      difficulty: input.difficulty,
      inputFormat: input.inputFormat ?? "",
      outputFormat: input.outputFormat ?? "",
      constraints: input.constraints ?? "",
      sampleInput: input.sampleInput ?? "",
      sampleOutput: input.sampleOutput ?? "",
      marks: input.marks,
      starterCode: input.starterCode ?? {},
      order,
      isActive: true,
    });
    await CodingTestCaseModel.insertMany(
      (input.testCases ?? []).map((testCase, index) => ({
        assessmentId,
        questionId: question._id,
        ...testCase,
        order: index,
      })),
    );
    return this.get(assessmentId, true);
  },

  async updateQuestion(questionId: string, input: QuestionInput) {
    await connectToDatabase();
    const question = await CodingQuestionModel.findById(questionId).lean<CodingQuestionDocument | null>();
    if (!question || !question.isActive) throw new NotFoundError("Coding question was not found");
    const assessment = await findAssessment(objectId(question.assessmentId), true);
    if (assessment.status !== "draft") throw new ConflictError("Unpublish an assessment before editing its questions");
    const { testCases, ...fields } = input;
    if (Object.keys(fields).length) await CodingQuestionModel.updateOne({ _id: questionId }, { $set: fields });
    if (testCases) {
      await CodingTestCaseModel.deleteMany({ questionId });
      await CodingTestCaseModel.insertMany(testCases.map((item, order) => ({
        ...item,
        order,
        questionId,
        assessmentId: question.assessmentId,
      })));
    }
    return this.get(objectId(question.assessmentId), true);
  },

  async deleteQuestion(questionId: string) {
    await connectToDatabase();
    const question = await CodingQuestionModel.findById(questionId).lean<CodingQuestionDocument | null>();
    if (!question) throw new NotFoundError("Coding question was not found");
    const assessment = await findAssessment(objectId(question.assessmentId), true);
    if (assessment.status !== "draft") throw new ConflictError("Unpublish an assessment before editing its questions");
    await CodingQuestionModel.updateOne({ _id: questionId }, { $set: { isActive: false } });
    return this.get(objectId(question.assessmentId), true);
  },

  async start(id: string, studentSessionId: string) {
    const assessment = await findAssessment(id);
    if (assessment.status !== "published") throw new NotFoundError("Coding assessment was not found");
    const { questions, maxScore } = await questionStats(id);
    if (!questions.length) throw new ConflictError("This assessment has no available questions");
    const existing = await CodingAssessmentAttemptModel.findOne({ assessmentId: id, studentSessionId }).lean();
    if (existing) {
      if (existing.status === "in_progress" && existing.expiresAt > new Date()) return this.attempt(id, objectId(existing._id), studentSessionId);
      throw new ConflictError("You have already used your attempt for this assessment");
    }
    const startedAt = new Date();
    const attempt = await CodingAssessmentAttemptModel.create({
      assessmentId: id,
      studentSessionId,
      status: "in_progress",
      startedAt,
      expiresAt: new Date(startedAt.getTime() + assessment.durationSeconds * 1000),
      maxScore,
      score: 0,
    });
    return this.attempt(id, objectId(attempt._id), studentSessionId);
  },

  async currentAttempt(id: string, studentSessionId: string) {
    await findAssessment(id);
    const attempt = await CodingAssessmentAttemptModel.findOne({ assessmentId: id, studentSessionId }).sort({ createdAt: -1 }).lean();
    if (!attempt) throw new NotFoundError("No attempt was found for this assessment");
    return this.attempt(id, objectId(attempt._id), studentSessionId, true);
  },

  async attempt(assessmentId: string, attemptId: string, studentSessionId: string, allowFinished = false) {
    const attempt = await ownedAttempt(attemptId, studentSessionId, allowFinished);
    if (objectId(attempt.assessmentId) !== assessmentId) throw new ForbiddenError("Attempt does not belong to this assessment");
    const assessment = await findAssessment(assessmentId, true);
    const { questions } = await questionStats(assessmentId);
    const submissions = await CodeSubmissionModel.find({ attemptId })
      .sort({ createdAt: -1 })
      .select("questionId language sourceCode status passedTestCases totalTestCases awardedMarks createdAt")
      .lean();
    const latest = new Map<string, (typeof submissions)[number]>();
    for (const submission of submissions) {
      const key = objectId(submission.questionId);
      if (!latest.has(key)) latest.set(key, submission);
    }
    return {
      id: objectId(attempt._id),
      assessment: {
        id: objectId(assessment._id),
        title: assessment.title,
        durationSeconds: assessment.durationSeconds,
        supportedLanguages: assessment.supportedLanguages,
      },
      status: attempt.status,
      startedAt: attempt.startedAt.toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
      serverNow: new Date().toISOString(),
      score: attempt.score,
      maxScore: attempt.maxScore,
      questions: questions.map((question) => ({
        ...questionDto(question),
        latestSubmission: latest.has(objectId(question._id))
          ? {
              language: latest.get(objectId(question._id))!.language,
              sourceCode: latest.get(objectId(question._id))!.sourceCode,
              status: latest.get(objectId(question._id))!.status,
            }
          : undefined,
      })),
    };
  },

  async run(input: {
    attemptId: string;
    questionId: string;
    studentSessionId: string;
    language: CodingLanguage;
    sourceCode: string;
    stdin: string;
  }) {
    const attempt = await ownedAttempt(input.attemptId, input.studentSessionId);
    const assessmentId = objectId(attempt.assessmentId);
    const assessment = await findAssessment(assessmentId);
    if (!assessment.supportedLanguages.includes(input.language)) throw new ValidationError("That language is not enabled for this assessment");
    const question = await CodingQuestionModel.findOne({ _id: input.questionId, assessmentId, isActive: true }).lean<CodingQuestionDocument | null>();
    if (!question) throw new NotFoundError("Coding question was not found");
    const result = await executeCode({ language: input.language, sourceCode: input.sourceCode, stdin: input.stdin });
    return publicExecution(result);
  },

  async submit(input: {
    attemptId: string;
    questionId: string;
    studentSessionId: string;
    language: CodingLanguage;
    sourceCode: string;
  }) {
    const attempt = await ownedAttempt(input.attemptId, input.studentSessionId);
    const assessmentId = objectId(attempt.assessmentId);
    const assessment = await findAssessment(assessmentId);
    if (!assessment.supportedLanguages.includes(input.language)) throw new ValidationError("That language is not enabled for this assessment");
    const question = await CodingQuestionModel.findOne({ _id: input.questionId, assessmentId, isActive: true }).lean<CodingQuestionDocument | null>();
    if (!question) throw new NotFoundError("Coding question was not found");
    const cases = await CodingTestCaseModel.find({ questionId: question._id }).sort({ order: 1 }).lean();
    if (!cases.length) throw new ConflictError("This question has no test cases configured");
    return evaluateCase({ ...input, assessmentId, question, testCases: cases });
  },

  async finish(assessmentId: string, attemptId: string, studentSessionId: string) {
    const attempt = await ownedAttempt(attemptId, studentSessionId, true);
    if (objectId(attempt.assessmentId) !== assessmentId) throw new ForbiddenError("Attempt does not belong to this assessment");
    if (attempt.status === "in_progress") {
      const now = new Date();
      await CodingAssessmentAttemptModel.updateOne(
        { _id: attemptId, status: "in_progress" },
        { $set: { status: now >= attempt.expiresAt ? "timed_out" : "submitted", submittedAt: now } },
      );
    }
    return this.attempt(assessmentId, attemptId, studentSessionId, true);
  },

  async recordEvent(input: {
    assessmentId: string;
    attemptId: string;
    studentSessionId: string;
    eventType: string;
    severity: ProctorSeverity;
    details: Record<string, string | number | boolean>;
    occurredAt?: string;
  }) {
    await ownedAttempt(input.attemptId, input.studentSessionId);
    const attempt = await CodingAssessmentAttemptModel.findById(input.attemptId).lean();
    if (!attempt || objectId(attempt.assessmentId) !== input.assessmentId) throw new ForbiddenError("Attempt does not belong to this assessment");
    const event = await ProctoringEventModel.create({
      ...input,
      occurredAt: input.occurredAt ? new Date(input.occurredAt) : new Date(),
    });
    return { id: objectId(event._id), eventType: event.eventType, severity: event.severity, occurredAt: event.occurredAt.toISOString() };
  },

  async eventsForAttempt(attemptId: string, page: number, limit: number) {
    await connectToDatabase();
    const filter = { attemptId };
    const [items, total] = await Promise.all([
      ProctoringEventModel.find(filter).sort({ occurredAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      ProctoringEventModel.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async eventsForAssessment(assessmentId: string, page: number, limit: number) {
    await findAssessment(assessmentId, true);
    const filter = { assessmentId };
    const [items, total] = await Promise.all([
      ProctoringEventModel.find(filter)
        .sort({ occurredAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ProctoringEventModel.countDocuments(filter),
    ]);
    return {
      items: items.map((event) => ({
        id: objectId(event._id),
        attemptId: objectId(event.attemptId),
        studentLabel: `Student ${event.studentSessionId.slice(0, 6)}`,
        eventType: event.eventType,
        severity: event.severity,
        details: event.details,
        occurredAt: event.occurredAt.toISOString(),
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  },

  async monitor(assessmentId: string, page: number, limit: number) {
    const assessment = await findAssessment(assessmentId, true);
    const filter = { assessmentId };
    const [attempts, total] = await Promise.all([
      CodingAssessmentAttemptModel.find(filter).sort({ startedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      CodingAssessmentAttemptModel.countDocuments(filter),
    ]);
    const ids = attempts.map((attempt) => attempt._id);
    const counts = ids.length
      ? await ProctoringEventModel.aggregate<{ _id: unknown; count: number }>([
          { $match: { attemptId: { $in: ids }, severity: { $in: ["warning", "high"] } } },
          { $group: { _id: "$attemptId", count: { $sum: 1 } } },
        ])
      : [];
    const cameraEvents = ids.length
      ? await ProctoringEventModel.find({ attemptId: { $in: ids }, eventType: { $in: ["camera_connected", "camera_reconnected", "camera_disconnected", "camera_permission_denied", "camera_error"] } })
          .sort({ occurredAt: -1 })
          .select("attemptId eventType")
          .lean()
      : [];
    const countByAttempt = new Map(counts.map((entry) => [objectId(entry._id), entry.count]));
    const cameraByAttempt = new Map<string, string>();
    for (const event of cameraEvents) {
      const key = objectId(event.attemptId);
      if (!cameraByAttempt.has(key)) {
        cameraByAttempt.set(key, event.eventType === "camera_connected" || event.eventType === "camera_reconnected" ? "Connected" : "Disconnected");
      }
    }
    return {
      assessment: { id: objectId(assessment._id), title: assessment.title },
      items: attempts.map((attempt) => ({
        id: objectId(attempt._id),
        studentLabel: `Student ${attempt.studentSessionId.slice(0, 6)}`,
        status: attempt.status,
        startedAt: attempt.startedAt.toISOString(),
        expiresAt: attempt.expiresAt.toISOString(),
        remainingSeconds: attempt.status === "in_progress" ? Math.max(0, Math.ceil((attempt.expiresAt.getTime() - Date.now()) / 1000)) : 0,
        score: attempt.score,
        maxScore: attempt.maxScore,
        suspiciousEvents: countByAttempt.get(objectId(attempt._id)) ?? 0,
        cameraStatus: cameraByAttempt.get(objectId(attempt._id)) ?? "Unknown",
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  },

  async results(assessmentId: string, page: number, limit: number) {
    const monitored = await this.monitor(assessmentId, page, limit);
    const ids = monitored.items.map((item) => item.id);
    const latestSubmissions = ids.length
      ? await CodeSubmissionModel.find({ attemptId: { $in: ids } }).sort({ createdAt: -1 }).lean()
      : [];
    const grouped = new Map<string, typeof latestSubmissions>();
    for (const submission of latestSubmissions) {
      const key = objectId(submission.attemptId);
      const current = grouped.get(key) ?? [];
      if (!current.some((item) => objectId(item.questionId) === objectId(submission.questionId))) current.push(submission);
      grouped.set(key, current);
    }
    return {
      ...monitored,
      items: monitored.items.map((attempt) => {
        const submissions = grouped.get(attempt.id) ?? [];
        return {
          ...attempt,
          questionsAttempted: new Set(submissions.map((submission) => objectId(submission.questionId))).size,
          testCasesPassed: submissions.reduce((sum, submission) => sum + submission.passedTestCases, 0),
          testCasesTotal: submissions.reduce((sum, submission) => sum + submission.totalTestCases, 0),
          executionErrors: submissions.filter((submission) => submission.status !== "accepted").length,
          submittedAt: submissions[0]?.createdAt?.toISOString() ?? null,
        };
      }),
    };
  },

  async exportResults(assessmentId: string) {
    await findAssessment(assessmentId, true);
    const firstPage = await this.results(assessmentId, 1, 100);
    const allItems = [...firstPage.items];
    for (let page = 2; page <= firstPage.meta.totalPages; page += 1) {
      const nextPage = await this.results(assessmentId, page, 100);
      allItems.push(...nextPage.items);
    }
    const columns = ["student", "attempt_id", "status", "score", "max_score", "questions_attempted", "test_cases_passed", "test_cases_total", "execution_errors", "proctoring_events", "started_at", "submitted_at"];
    const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    return [
      columns.join(","),
      ...allItems.map((item) => [
        item.studentLabel,
        item.id,
        item.status,
        item.score,
        item.maxScore,
        item.questionsAttempted,
        item.testCasesPassed,
        item.testCasesTotal,
        item.executionErrors,
        item.suspiciousEvents,
        item.startedAt,
        item.submittedAt,
      ].map(escape).join(",")),
    ].join("\r\n");
  },
};

async function awaitTestCases(questionId: import("mongoose").Types.ObjectId | string) {
  const cases = await CodingTestCaseModel.find({ questionId }).sort({ order: 1 }).lean();
  return cases.map((item) => ({
    id: objectId(item._id),
    input: item.input,
    expectedOutput: item.expectedOutput,
    isHidden: item.isHidden,
    order: item.order,
  }));
}
