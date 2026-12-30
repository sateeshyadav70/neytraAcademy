import { describe, expect, it } from "vitest";
import { ForbiddenError } from "@/lib/errors";
import { requireAttemptOwner } from "@/modules/coding-assessment/auth";
import {
  createQuestionBody,
  proctorEventBody,
  runCodeBody,
} from "@/modules/coding-assessment/validation";

describe("Coding assessment validation and ownership", () => {
  it("accepts a question while keeping hidden test case flags explicit", () => {
    const parsed = createQuestionBody.parse({
      title: "Pair sum",
      statement: "Return the positions of two numbers that add to the target.",
      difficulty: "easy",
      marks: 5,
      testCases: [
        { input: "4 9\n2 7 11 15", expectedOutput: "0 1", isHidden: true },
      ],
    });
    expect(parsed.testCases[0]?.isHidden).toBe(true);
    expect(parsed.testCases).toHaveLength(1);
  });

  it("rejects unsupported languages and oversized submitted source", () => {
    const base = {
      attemptId: "507f1f77bcf86cd799439011",
      sourceCode: "print('hello')",
      stdin: "",
    };
    expect(runCodeBody.safeParse({ ...base, language: "brainfuck" }).success).toBe(false);
    expect(runCodeBody.safeParse({ ...base, language: "python", sourceCode: "x".repeat(30001) }).success).toBe(false);
  });

  it("validates proctor event identifiers and severity", () => {
    const parsed = proctorEventBody.parse({
      assessmentId: "507f1f77bcf86cd799439011",
      attemptId: "507f1f77bcf86cd799439012",
      eventType: "visibility_hidden",
      severity: "warning",
      details: { source: "document" },
    });
    expect(parsed.eventType).toBe("visibility_hidden");
    expect(proctorEventBody.safeParse({ ...parsed, severity: "disqualify" }).success).toBe(false);
  });

  it("rejects attempts owned by a different student session", () => {
    expect(() => requireAttemptOwner("student-a", "student-b")).toThrow(ForbiddenError);
    expect(() => requireAttemptOwner("student-a", "student-a")).not.toThrow();
  });
});
