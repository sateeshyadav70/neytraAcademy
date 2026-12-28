"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Flag } from "lucide-react";
import { motion } from "motion/react";
import { request, send, failure } from "@/lib/api/client";
import { useExamAnswers } from "@/hooks/useExamAnswers";
import { QuestionPalette } from "@/components/test/QuestionPalette";
import { Countdown } from "@/components/test/Countdown";
import { Prompt, Choices } from "@/components/question/Question";
import type { ActiveAttemptDTO } from "@/modules/attempt/types";
import { PageSkeleton } from "@/components/ui/LoadingSkeleton";

type Session = { attempt: ActiveAttemptDTO; deadline: number };
type Navigation = { current: number; visited: number[]; marked: number[] };
function resume(attempt: ActiveAttemptDTO): Navigation {
  const initial = { current: 0, visited: [0], marked: [] };
  try {
    const nav = JSON.parse(
      localStorage.getItem("review:" + attempt.id) ?? "null",
    );
    if (
      Number.isInteger(nav?.current) &&
      attempt.questions[nav.current] &&
      Array.isArray(nav.visited) &&
      Array.isArray(nav.marked)
    )
      return nav;
  } catch {}
  return initial;
}

export function TestEngine({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const [session, setSession] = useState<Session>();
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const start = performance.now();
    request<ActiveAttemptDTO>("attempts/" + attemptId, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
    })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (data.status !== "in_progress") {
          router.replace("/result/" + attemptId);
          return;
        }
        const midpoint = (start + performance.now()) / 2;
        setSession({
          attempt: data,
          deadline:
            midpoint + Date.parse(data.expiresAt) - Date.parse(data.serverNow),
        });
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(failure(e));
      });
    return () => controller.abort();
  }, [attemptId, router]);
  if (error)
    return (
      <div className="panel pad mt-6">
        <h1>Unable to open test</h1>
        <p role="alert">{error}</p>
        <div className="actions">
          <button className="btn" onClick={() => location.reload()}>
            Retry
          </button>
          <Link href="/online-test">Browse tests</Link>
        </div>
      </div>
    );
  return session ? (
    <Exam {...session} />
  ) : (
    <PageSkeleton variant="exam" />
  );
}

function Exam({ attempt, deadline }: Session) {
  const router = useRouter();
  const [nav, setNav] = useState(() => resume(attempt));
  const { current, visited, marked } = nav;
  const { answers, status, save, error, flush, retry } =
    useExamAnswers(attempt);
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false),
    timedOut = useRef(false);
  const nextLock = useRef(false);
  const [nextBusy, setNextBusy] = useState(false);
  const confirm = useRef<HTMLDialogElement>(null);
  const prompt = useRef<HTMLHeadingElement>(null);
  const questions = attempt.questions;
  const q = questions[current]!;
  const id = q.questionId;
  const answered = Object.values(answers).filter(Boolean).length;
  const unanswered = questions.length - answered;
  const disabled = busy || expired;
  const review = marked.includes(current);
  useEffect(() => {
    try {
      localStorage.setItem("review:" + attempt.id, JSON.stringify(nav));
    } catch {}
  }, [attempt.id, nav]);
  function go(n: number) {
    if (disabled || !questions[n]) return;
    setNav((prev) => ({
      ...prev,
      current: n,
      visited: prev.visited.includes(n) ? prev.visited : [...prev.visited, n],
    }));
    prompt.current?.focus({ preventScroll: true });
    prompt.current?.scrollIntoView({ block: "start" });
  }
  const finish = useCallback(async () => {
    if (lock.current) return;
    lock.current = true;
    confirm.current?.close();
    setBusy(true);
    setMessage("");
    try {
      if (!timedOut.current && !(await flush()) && !timedOut.current) {
        setMessage("Retry all unsaved answers before submitting.");
        setBusy(false);
        lock.current = false;
        return;
      }
      await send("attempts/" + attempt.id + "/submit");
      try {
        localStorage.removeItem("review:" + attempt.id);
      } catch {}
      router.replace("/result/" + attempt.id);
    } catch (e) {
      setMessage(failure(e));
      lock.current = false;
      setBusy(false);
    }
  }, [attempt.id, flush, router]);
  const expire = useCallback(() => {
    if (timedOut.current) return;
    timedOut.current = true;
    setExpired(true);
    void finish();
  }, [finish]);
  const summary =
    answered +
    " answered · " +
    unanswered +
    " unanswered · " +
    marked.length +
    " marked for review";
  return (
    <div className="exam">
      <h1>{attempt.testTitle}</h1>
      <div className="exam-grid">
        <div className="exam-clock">
          <Countdown deadline={deadline} expire={expire} />
        </div>
        <section className="panel pad exam-question">
          <div className="flex justify-between flex-wrap items-center gap-2">
            <h2 ref={prompt} tabIndex={-1}>
              Question {current + 1} of {questions.length}
            </h2>
            <span className="muted text-sm" role="status">
              {status[id] ?? (answers[id] ? "Saved" : "Unanswered")}
            </span>
          </div>
          <Prompt key={"prompt-" + id} question={q} />
          <Choices
            key={id}
            name={id}
            options={q.options}
            selected={answers[id] ?? undefined}
            disabled={disabled}
            onSelect={(value) => void save(id, value)}
          />
          <div className="actions">
            <button
              className="btn"
              disabled={disabled || !answers[id]}
              onClick={() => void save(id, null)}
            >
              Clear response
            </button>
            <button
              className={"btn " + (review ? "marked" : "")}
              disabled={disabled}
              aria-pressed={review}
              onClick={() =>
                setNav({
                  ...nav,
                  marked: review
                    ? marked.filter((n) => n !== current)
                    : [...marked, current],
                })
              }
            >
              <Flag />
              {review ? "Unmark review" : "Mark for review"}
            </button>
          </div>
          <div className="actions mt-5 border-t border-slate-200 pt-5">
            <button
              className="btn"
              disabled={disabled || current === 0}
              onClick={() => go(current - 1)}
            >
              Previous
            </button>
            <button
              className="btn"
              disabled={disabled || current === questions.length - 1}
              onClick={() => go(current + 1)}
            >
              Next
            </button>
            <button
              className="btn primary"
              disabled={disabled || nextBusy || current === questions.length - 1}
              onClick={async () => {
                if (nextLock.current) return;
                nextLock.current = true;
                setNextBusy(true);
                try {
                  if (await flush()) go(current + 1);
                } finally {
                  nextLock.current = false;
                  setNextBusy(false);
                }
              }}
            >
              {nextBusy ? "Saving…" : "Save and Next"}
            </button>
          </div>
        </section>
        <aside className="panel pad stack exam-palette">
          <QuestionPalette
            questions={questions}
            answers={answers}
            current={current}
            visited={visited}
            marked={marked}
            disabled={disabled}
            go={go}
          />
          {error && !expired && (
            <div role="alert">
              {error}
              <button className="btn" disabled={busy} onClick={retry}>
                Retry unsaved answers
              </button>
            </div>
          )}
          {message && <p role="alert">{message}</p>}
          {expired && (
            <p role="status">Time is up. Only saved answers count.</p>
          )}
          <button
            className="btn primary"
            disabled={busy}
            onClick={() =>
              expired ? void finish() : confirm.current?.showModal()
            }
          >
            {busy
              ? "Submitting…"
              : expired
                ? "Retry submission"
                : "Submit Test"}
          </button>
        </aside>
      </div>
      {error && !expired && (
        <p role="alert" className="mt-4">
          Some answers were not saved. Use Retry unsaved answers in the palette.
        </p>
      )}
      <dialog ref={confirm} aria-labelledby="confirm-title" data-lenis-prevent>
        <motion.div
          initial={false}
          whileInView={{ scale: [0.97, 1], opacity: [0.8, 1] }}
          className="pad stack"
        >
          <h2 id="confirm-title">Submit this test?</h2>
          <p>{summary}</p>
          <p>
            Saved answers, including those marked for review, will be graded.
            You cannot change them after submission.
          </p>
          <div className="actions">
            <button className="btn" onClick={() => confirm.current?.close()}>
              Keep working
            </button>
            <button
              className="btn primary"
              disabled={busy}
              onClick={() => void finish()}
            >
              Confirm submission
            </button>
          </div>
        </motion.div>
      </dialog>
    </div>
  );
}
