"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import type { ActiveAttemptDTO } from "@/modules/attempt/types";
import { send, failure } from "@/lib/api/client";

type Status = Record<string, "Saving…" | "Saved" | "Not saved">;
export function useExamAnswers(attempt: ActiveAttemptDTO) {
  const [answers, change] = useState<Record<string, string | null>>(attempt.selectedAnswers);
  const [status, update] = useState<Status>({});
  const versions = useRef({ ...attempt.answerVersions });
  const pending = useRef(new Map<string, Promise<void>>());
  const errors = useRef(new Map<string, string>());
  const [error, setError] = useState("");
  const save = useCallback(
    (questionId: string, selectedOptionId: string | null) => {
      const version = (versions.current[questionId] ?? 0) + 1;
      versions.current[questionId] = version;
      change((prev) => ({ ...prev, [questionId]: selectedOptionId }));
      errors.current.delete(questionId);
      setError(errors.current.values().next().value ?? "");
      update((prev) => ({ ...prev, [questionId]: "Saving…" }));
      // Serialize edits per question. A timed-out older write is also fenced by MongoDB.
      const previous = pending.current.get(questionId);
      const task = (async () => {
        if (previous) await previous;
        if (versions.current[questionId] !== version) return;
        try {
          await send<ActiveAttemptDTO>(
            "attempts/" + attempt.id + "/answers",
            { questionId, selectedOptionId, version },
            "PATCH",
          );
          if (versions.current[questionId] === version)
            update((prev) => ({ ...prev, [questionId]: "Saved" }));
        } catch (e) {
          if (versions.current[questionId] !== version) return;
          errors.current.set(questionId, failure(e));
          setError(failure(e));
          update((prev) => ({ ...prev, [questionId]: "Not saved" }));
        } finally {
          if (versions.current[questionId] === version) pending.current.delete(questionId);
        }
      })();
      pending.current.set(questionId, task);
      return task;
    },
    [attempt.id],
  );
  const flush = useCallback(async () => {
    while (pending.current.size) await Promise.all([...pending.current.values()]);
    return !errors.current.size;
  }, []);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (pending.current.size || errors.current.size) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  function retry() {
    for (const id of [...errors.current.keys()]) void save(id, answers[id] ?? null);
  }
  return { answers, status, error, save, flush, retry };
}
