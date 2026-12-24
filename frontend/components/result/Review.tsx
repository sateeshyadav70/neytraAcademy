"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Prompt } from "@/components/question/Question";
import type { AttemptResultDTO } from "@/modules/attempt/types";
import { useIntersectionReveal } from "@/hooks/useIntersectionReveal";
const Performance = dynamic(() => import("./Performance"), { ssr: false });
export function Review({ result: r }: { result: AttemptResultDTO }) {
  const [filter, setFilter] = useState("All");
  const { ref, isVisible } = useIntersectionReveal();
  const filtered = r.review.filter(
    (q) =>
      filter === "All" ||
      filter === (q.isUnanswered ? "Unanswered" : q.isCorrect ? "Correct" : "Incorrect"),
  );
  return (
    <div className="stack">
      <section className="panel pad stack">
        <h2>Answer breakdown</h2>
        <div className="actions font-semibold">
          <span className="text-green-800">{r.correctCount} correct</span>
          <span className="text-red-700">{r.incorrectCount} incorrect</span>
          <span className="muted">{r.unansweredCount} unanswered</span>
        </div>
        <div
          ref={ref}
          className="h-3"
          role="img"
          aria-label={
            r.correctCount +
            " correct, " +
            r.incorrectCount +
            " incorrect, " +
            r.unansweredCount +
            " unanswered"
          }
        >
          {isVisible && (
            <Performance parts={[r.correctCount, r.incorrectCount, r.unansweredCount]} />
          )}
        </div>
      </section>
      <h2>Question review</h2>
      <div className="actions">
        {["All", "Correct", "Incorrect", "Unanswered"].map((f) => (
          <button
            key={f}
            className={"btn " + (filter === f ? "primary" : "")}
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <p role="status">{filtered.length} questions</p>
      {filtered.map((q) => {
        const label = (id: string | null) =>
          id ? id.toUpperCase() + " · " + q.options.find((o) => o.id === id)?.text : "Unanswered";
        return (
          <article key={q.questionId} className="panel pad">
            <h3>
              Q{q.order} · {q.isUnanswered ? "Unanswered" : q.isCorrect ? "Correct" : "Incorrect"}
            </h3>
            <Prompt question={q} />
            <p className="mt-4">Your answer — {label(q.selectedOptionId)}</p>
            <div className="solution">
              <strong>Correct answer — {label(q.correctOptionId)}</strong>
              <p className="mt-2 whitespace-pre-wrap">{q.explanation}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
