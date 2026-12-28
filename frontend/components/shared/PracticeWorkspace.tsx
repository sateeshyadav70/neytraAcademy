"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bookmark, Printer, MessageCircle, Share2, RotateCcw } from "lucide-react";
import { Prompt, Choices } from "@/components/question/Question";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useIntersectionReveal } from "@/hooks/useIntersectionReveal";
import { failure, request, send } from "@/lib/api/client";
import type {
  PublicQuestionDTO,
  CheckAnswerResultDTO,
  QuestionExplanationDTO,
} from "@/modules/question/types";
import { CommentsSkeleton } from "@/components/ui/LoadingSkeleton";

const Discussion = dynamic(() => import("./DiscussionThread"), {
  loading: () => <CommentsSkeleton />,
});

export function PrintButton() {
  return (
    <button className="btn no-print no-script-hide" onClick={() => window.print()}>
      <Printer />
      Print worksheet
    </button>
  );
}
export function PracticeWorkspace({
  questions,
  topicName,
  offset,
}: {
  questions: PublicQuestionDTO[];
  topicName: string;
  offset: number;
}) {
  useEffect(() => {
    // Client navigation can update the hash via history without setting CSS :target.
    function focusQuestion() {
      if (!/^#q-[a-f0-9]{24}$/i.test(location.hash)) return;
      const node = document.getElementById(location.hash.slice(1));
      node?.focus({ preventScroll: true });
      node?.scrollIntoView({ block: "start" });
    }
    const frame = requestAnimationFrame(focusQuestion);
    window.addEventListener("hashchange", focusQuestion);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", focusQuestion);
    };
  }, []);
  const { loaded, isBookmarked, toggleBookmark, error } = useBookmarks();
  return (
    <div className="stack">
      {error && <p role="alert">{error}</p>}
      {questions.map((q, i) => (
        <Question
          key={q.id}
          q={q}
          number={offset + i + 1}
          saved={isBookmarked(q.id)}
          ready={loaded}
          toggle={() =>
            toggleBookmark({
              id: q.id,
              topicId: q.topicId,
              topicName,
              questionText: q.questionText,
              difficulty: q.difficulty,
            })
          }
        />
      ))}
    </div>
  );
}

function Question({
  q,
  number,
  saved,
  ready,
  toggle,
}: {
  q: PublicQuestionDTO;
  number: number;
  saved: boolean;
  ready: boolean;
  toggle: () => void;
}) {
  const [choice, setChoice] = useState<string>();
  const [answer, setAnswer] = useState<QuestionExplanationDTO>();
  const [busy, setBusy] = useState(false);
  const checkLock = useRef(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [share, setShare] = useState("");
  const { ref, isVisible } = useIntersectionReveal();
  const path = "questions/" + q.id;
  async function check(id?: string) {
    if (checkLock.current) return;
    checkLock.current = true;
    setChoice(id);
    setError("");
    setBusy(true);
    try {
      const result = id
        ? await send<CheckAnswerResultDTO>(path + "/check", { selectedOptionId: id })
        : await request<QuestionExplanationDTO>(path + "/explanation");
      setAnswer(result.data);
    } catch (e) {
      setError(failure(e));
      setChoice(undefined);
    } finally {
      checkLock.current = false;
      setBusy(false);
    }
  }
  async function copy() {
    const link = location.href.split("#")[0] + "#q-" + q.id;
    try {
      await navigator.clipboard.writeText(link);
      setShare("Link copied");
    } catch {
      setShare(link);
    }
  }
  return (
    <article
      tabIndex={-1}
      className="panel pad question"
      id={"q-" + q.id}
      aria-label={"Question " + number}
    >
      <div className="flex items-center gap-3">
        <h2>Q{number}</h2>
        <span className="badge capitalize">{q.difficulty}</span>
        <div className="ml-auto flex no-print">
          <button
            className="icon"
            aria-label={saved ? "Remove bookmark" : "Bookmark"}
            aria-pressed={saved}
            disabled={!ready}
            onClick={toggle}
          >
            <Bookmark fill={saved ? "currentColor" : "none"} />
          </button>
          <button className="icon" onClick={copy} aria-label="Share question">
            <Share2 />
          </button>
        </div>
      </div>
      {share && (
        <p role="status" className="text-sm text-green-800 no-print">
          {share}
        </p>
      )}
      <Prompt question={q} />
      <Choices
        name={q.id}
        options={q.options}
        selected={choice}
        correct={answer?.correctOptionId}
        disabled={busy || !!answer}
        onSelect={check}
      />
      <div className="no-print">
        <div className="actions">
          {answer ? (
            <button
              className="btn"
              onClick={() => {
                setAnswer(undefined);
                setChoice(undefined);
              }}
            >
              <RotateCcw />
              Try again
            </button>
          ) : (
            <button className="btn primary" disabled={busy} onClick={() => check()}>
              View Answer
            </button>
          )}
          <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>
            <MessageCircle />
            Discuss
          </button>
        </div>
        <div role="status">
          {busy && (choice ? "Checking answer…" : "Loading answer…")}
          <AnimatePresence>
            {answer && (
              <motion.div
                className="overflow-hidden"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
              >
                <div className="solution">
                  <strong
                    className={choice && choice !== answer.correctOptionId ? "text-red-700" : ""}
                  >
                    {choice
                      ? choice === answer.correctOptionId
                        ? "Correct! "
                        : "Incorrect. "
                      : ""}
                    Answer {answer.correctOptionId.toUpperCase()} ·{" "}
                    {q.options.find((o) => o.id === answer.correctOptionId)?.text}
                  </strong>
                  <p className="whitespace-pre-wrap mt-2">{answer.explanation}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {busy && (
            <div className="answer-skeleton" aria-hidden="true">
              <span className="skeleton-block skeleton-line skeleton-line-short" />
              <span className="skeleton-block skeleton-line" />
              <span className="skeleton-block skeleton-line skeleton-line-medium" />
            </div>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <div ref={ref}>
          {open && (isVisible ? <Discussion questionId={q.id} /> : <p>Loading discussion…</p>)}
        </div>
      </div>
    </article>
  );
}
