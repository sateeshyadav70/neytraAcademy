"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Terminal,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import {
  codingSend,
  CODING_LANGUAGE_LABELS,
  type CodingLanguage,
  type RunResult,
} from "@/lib/coding-assessment";
import {
  CODING_PRACTICE_PROBLEMS,
  getAdjacentProblems,
  type PracticeProblem,
  type PracticeTestCase,
} from "@/lib/coding-practice-problems";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="compiler-editor-loading" role="status">
      Loading code editor…
    </div>
  ),
});

type LeftTab = "description" | "examples" | "hints";
type BottomTab = "cases" | "output";
type PracticeResponse = {
  results: (RunResult & { passed: boolean })[];
  passed: number;
  total: number;
};

const LANGUAGES = Object.keys(CODING_LANGUAGE_LABELS) as CodingLanguage[];

const MONACO_LANG: Record<CodingLanguage, string> = {
  python: "python",
  c: "c",
  cpp: "cpp",
  java: "java",
  javascript: "javascript",
  typescript: "typescript",
  csharp: "csharp",
  go: "go",
  rust: "rust",
  php: "php",
  ruby: "ruby",
};

function draftKey(slug: string, language: CodingLanguage) {
  return `neytra:practice:v3:${slug}:${language}`;
}

const TIMER_PRESETS = [5, 10, 15, 20, 30, 45, 60];

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function CodingPracticeWorkspace({ problem }: { problem: PracticeProblem }) {
  return <CodingPracticeWorkspaceInner key={problem.slug} problem={problem} />;
}

function CodingPracticeWorkspaceInner({ problem }: { problem: PracticeProblem }) {
  const router = useRouter();
  const [language, setLanguage] = useState<CodingLanguage>("python");
  const [code, setCode] = useState<string>(problem.starterCode.python);
  const [testCases, setTestCases] = useState<PracticeTestCase[]>(problem.testCases);
  const [selectedCase, setSelectedCase] = useState(0);
  const [leftTab, setLeftTab] = useState<LeftTab>("description");
  const [bottomTab, setBottomTab] = useState<BottomTab>("cases");
  const [showHint, setShowHint] = useState(false);
  const [fontSize, setFontSize] = useState(14);
  const [editorTheme, setEditorTheme] = useState<"vs-dark" | "light">("vs-dark");
  const [result, setResult] = useState<PracticeResponse>();
  const [resultNames, setResultNames] = useState<string[]>([]);
  const [busyMode, setBusyMode] = useState<"sample" | "all" | null>(null);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Reverse countdown practice timer
  const initialSeconds = problem.estimatedMinutes * 60;
  const [timerDuration, setTimerDuration] = useState(initialSeconds);
  const [timerRemaining, setTimerRemaining] = useState(initialSeconds);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerConfigOpen, setTimerConfigOpen] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(String(problem.estimatedMinutes));
  const [timerEpoch, setTimerEpoch] = useState(0);
  const deadlineRef = useRef<number | null>(null);
  const remainingRef = useRef(initialSeconds);
  const timerBoxRef = useRef<HTMLDivElement>(null);

  const runRef = useRef<(all: boolean) => void>(() => {});
  const { prev, next } = useMemo(() => getAdjacentProblems(problem.slug), [problem.slug]);

  const activeCase = useMemo<PracticeTestCase>(
    () =>
      testCases[selectedCase] ??
      testCases[0] ?? {
        name: "Example 1",
        input: "",
        expected: "",
      },
    [selectedCase, testCases],
  );

  // Sync Monaco theme with the app's light/dark toggle.
  useEffect(() => {
    const syncTheme = () => {
      const isLight = document.documentElement.dataset.theme === "light";
      setEditorTheme(isLight ? "light" : "vs-dark");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  // Close timer popover on outside click or Escape key.
  useEffect(() => {
    if (!timerConfigOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!timerBoxRef.current?.contains(event.target as Node)) {
        setTimerConfigOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTimerConfigOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [timerConfigOpen]);

  // Drift-free reverse countdown using a wall-clock deadline computed inside the effect.
  useEffect(() => {
    if (!timerRunning) {
      deadlineRef.current = null;
      return;
    }
    const deadline = Date.now() + remainingRef.current * 1000;
    deadlineRef.current = deadline;
    const interval = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      remainingRef.current = next;
      setTimerRemaining(next);
      if (next === 0) {
        deadlineRef.current = null;
        setTimerRunning(false);
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [timerRunning, timerEpoch]);

  function startOrPauseTimer() {
    if (timerRunning) {
      setTimerRunning(false);
      return;
    }
    const base = remainingRef.current > 0 ? remainingRef.current : timerDuration;
    remainingRef.current = base;
    setTimerRemaining(base);
    setTimerEpoch((epoch) => epoch + 1);
    setTimerRunning(true);
    setTimerConfigOpen(false);
  }

  function resetTimer() {
    remainingRef.current = timerDuration;
    setTimerRunning(false);
    setTimerRemaining(timerDuration);
  }

  function applyTimerMinutes(minutes: number, autoStart = false) {
    const clamped = Math.min(180, Math.max(1, Math.round(minutes)));
    const seconds = clamped * 60;
    remainingRef.current = seconds;
    setTimerDuration(seconds);
    setTimerRemaining(seconds);
    setCustomMinutes(String(clamped));
    setTimerConfigOpen(false);
    if (autoStart) {
      setTimerEpoch((epoch) => epoch + 1);
      setTimerRunning(true);
    } else {
      setTimerRunning(false);
    }
  }

  function addFiveMinutes() {
    const next = remainingRef.current + 5 * 60;
    remainingRef.current = next;
    setTimerDuration((cur) => Math.max(cur, next));
    setTimerRemaining(next);
    setTimerEpoch((epoch) => epoch + 1);
    setTimerRunning(true);
  }

  const timerState =
    timerRemaining === 0
      ? "is-done"
      : timerRunning
        ? timerRemaining <= 60
          ? "is-urgent"
          : "is-running"
        : timerRemaining < timerDuration
          ? "is-paused"
          : "is-idle";

  // Hydrate any saved draft for the initial language after mount.
  useEffect(() => {
    const saved = window.localStorage.getItem(draftKey(problem.slug, "python"));
    if (saved) {
      queueMicrotask(() => setCode(saved));
    }
  }, [problem.slug]);

  function handleCodeChange(nextCode: string) {
    setCode(nextCode);
    window.localStorage.setItem(draftKey(problem.slug, language), nextCode);
  }

  function handleLanguageChange(nextLanguage: CodingLanguage) {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(draftKey(problem.slug, language), code);
    }
    setLanguage(nextLanguage);
    const saved =
      typeof window !== "undefined"
        ? window.localStorage.getItem(draftKey(problem.slug, nextLanguage))
        : null;
    setCode(saved ?? problem.starterCode[nextLanguage]);
    setResult(undefined);
    setResultNames([]);
    setError("");
  }

  function handleReset() {
    const starter = problem.starterCode[language];
    setCode(starter);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(draftKey(problem.slug, language));
    }
    setResult(undefined);
    setResultNames([]);
    setError("");
  }

  async function copyText(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  const runTests = useCallback(
    async (all: boolean) => {
      if (busyMode) return;
      setBusyMode(all ? "all" : "sample");
      setError("");
      setResult(undefined);
      setBottomTab("output");
      try {
        const chosen = all ? testCases : [activeCase];
        const data = await codingSend<PracticeResponse>("coding-practice/run", {
          language,
          sourceCode: code,
          testCases: chosen.map(({ input, expected }) => ({
            input,
            expectedOutput: expected,
          })),
        });
        setResultNames(chosen.map((tc) => tc.name));
        setResult(data);
      } catch (reason) {
        setError(
          reason instanceof Error
            ? reason.message
            : "Could not execute your code right now. Please try again.",
        );
      } finally {
        setBusyMode(null);
      }
    },
    [activeCase, busyMode, code, language, testCases],
  );

  useEffect(() => {
    runRef.current = (all: boolean) => {
      void runTests(all);
    };
  }, [runTests]);

  function onEditorMount(
    instance: import("monaco-editor").editor.IStandaloneCodeEditor,
    monaco: typeof import("monaco-editor"),
  ) {
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current(false));
    instance.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
      () => runRef.current(true),
    );
  }

  function caseStatus(name: string): "passed" | "failed" | "idle" {
    if (!result) return "idle";
    const idx = resultNames.indexOf(name);
    if (idx === -1) return "idle";
    return result.results[idx]?.passed ? "passed" : "failed";
  }

  return (
    <div className="compiler-page">
      <div className="compiler-topbar">
        <Link className="compiler-back-link" href="/coding-assessment">
          <ArrowLeft size={16} aria-hidden="true" />
          All coding problems
        </Link>

        <div className="compiler-problem-switcher">
          {prev ? (
            <Link
              className="btn compiler-nav-btn"
              href={`/coding-practice/${prev.slug}`}
              title={`Previous: ${prev.title}`}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Prev</span>
            </Link>
          ) : (
            <span className="btn compiler-nav-btn is-disabled" aria-disabled="true">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Prev</span>
            </span>
          )}

          <label className="compiler-jump-select">
            <span className="sr-only">Jump to problem</span>
            <select
              className="field"
              value={problem.slug}
              onChange={(event) => router.push(`/coding-practice/${event.target.value}`)}
              aria-label="Select coding problem"
            >
              {CODING_PRACTICE_PROBLEMS.map((item) => (
                <option key={item.slug} value={item.slug}>
                  #{item.number} · {item.title} ({item.difficulty})
                </option>
              ))}
            </select>
          </label>

          {next ? (
            <Link
              className="btn compiler-nav-btn"
              href={`/coding-practice/${next.slug}`}
              title={`Next: ${next.title}`}
            >
              <span>Next</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : (
            <span className="btn compiler-nav-btn is-disabled" aria-disabled="true">
              <span>Next</span>
              <ArrowRight size={15} aria-hidden="true" />
            </span>
          )}
        </div>
      </div>

      <header className="compiler-header panel">
        <div className="compiler-header-main">
          <span className="compiler-num-badge">{problem.number}</span>
          <div>
            <p className="eyebrow">
              {problem.category} · {problem.tags.join(" · ")}
            </p>
            <h1>{problem.title}</h1>
          </div>
        </div>

        <div className="compiler-header-meta">
          <div
            ref={timerBoxRef}
            className={`compiler-timer-widget ${timerState}`}
            aria-label="Practice countdown timer"
          >
            <button
              type="button"
              className="compiler-timer-display"
              onClick={() => setTimerConfigOpen((open) => !open)}
              title="Click to set countdown timer"
              aria-expanded={timerConfigOpen}
            >
              <Timer size={15} aria-hidden="true" />
              <span role="timer" aria-live="off">
                {timerRemaining === 0 ? "00:00 · Time's up" : formatCountdown(timerRemaining)}
              </span>
            </button>

            <div className="compiler-timer-controls">
              <button
                type="button"
                className="compiler-timer-btn"
                onClick={startOrPauseTimer}
                aria-label={timerRunning ? "Pause timer" : "Start timer"}
                title={timerRunning ? "Pause timer" : timerRemaining === 0 ? "Restart timer" : "Start timer"}
              >
                {timerRunning ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
              </button>
              <button
                type="button"
                className="compiler-timer-btn"
                onClick={resetTimer}
                aria-label="Reset timer"
                title="Reset timer"
              >
                <RotateCcw size={13} aria-hidden="true" />
              </button>
              {timerRemaining === 0 && (
                <button
                  type="button"
                  className="compiler-timer-extend"
                  onClick={addFiveMinutes}
                  title="Add 5 more minutes"
                >
                  +5m
                </button>
              )}
            </div>

            {timerConfigOpen && (
              <div className="compiler-timer-popover" role="dialog" aria-label="Set practice timer">
                <p className="compiler-timer-title">Set reverse countdown</p>
                <div className="compiler-timer-presets">
                  {TIMER_PRESETS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      className={timerDuration === mins * 60 ? "active" : ""}
                      onClick={() => applyTimerMinutes(mins, true)}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
                <form
                  className="compiler-timer-custom"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const parsed = Number(customMinutes);
                    if (Number.isFinite(parsed) && parsed >= 1) {
                      applyTimerMinutes(parsed, true);
                    }
                  }}
                >
                  <label>
                    <span className="sr-only">Custom minutes</span>
                    <input
                      type="number"
                      className="field"
                      min={1}
                      max={180}
                      value={customMinutes}
                      onChange={(event) => setCustomMinutes(event.target.value)}
                      placeholder="Minutes"
                    />
                  </label>
                  <span className="muted text-sm">min</span>
                  <button type="submit" className="btn primary">
                    Start
                  </button>
                </form>
              </div>
            )}
          </div>

          <span className={`coding-difficulty difficulty-${problem.difficulty}`}>
            {problem.difficulty}
          </span>
          <span className="compiler-meta-chip">
            <Trophy size={14} aria-hidden="true" />
            {problem.marks} marks
          </span>
          <span className="compiler-meta-chip">
            <Clock3 size={14} aria-hidden="true" />
            ~{problem.estimatedMinutes} min
          </span>
        </div>
      </header>

      <div className="compiler-split">
        <section className="panel compiler-problem-pane" aria-label="Problem description">
          <div className="compiler-pane-tabs" role="tablist" aria-label="Problem sections">
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === "description"}
              className={leftTab === "description" ? "active" : ""}
              onClick={() => setLeftTab("description")}
            >
              Description
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === "examples"}
              className={leftTab === "examples" ? "active" : ""}
              onClick={() => setLeftTab("examples")}
            >
              Examples ({problem.testCases.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === "hints"}
              className={leftTab === "hints" ? "active" : ""}
              onClick={() => setLeftTab("hints")}
            >
              Hints
            </button>
          </div>

          <div className="compiler-problem-body">
            {leftTab === "description" && (
              <>
                <div className="compiler-statement">
                  {problem.statement.split("\n").map((line, index) => (
                    <p key={index}>{line}</p>
                  ))}
                </div>

                <div className="compiler-spec-group">
                  <h2>Input format</h2>
                  <p>{problem.inputFormat}</p>
                </div>

                <div className="compiler-spec-group">
                  <h2>Output format</h2>
                  <p>{problem.outputFormat}</p>
                </div>

                <div className="compiler-spec-group">
                  <h2>Constraints</h2>
                  <pre className="compiler-code-box">{problem.constraints}</pre>
                </div>

                <div className="compiler-spec-group">
                  <div className="compiler-example-head">
                    <h2>Sample Example</h2>
                    <button
                      type="button"
                      className="compiler-inline-btn"
                      onClick={() =>
                        void copyText("sample-input", problem.testCases[0]?.input ?? "")
                      }
                    >
                      {copiedId === "sample-input" ? (
                        <>
                          <Check size={13} aria-hidden="true" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy size={13} aria-hidden="true" /> Copy input
                        </>
                      )}
                    </button>
                  </div>
                  <div className="compiler-sample-pair">
                    <div>
                      <span>Input</span>
                      <pre className="compiler-code-box">{problem.testCases[0]?.input ?? ""}</pre>
                    </div>
                    <div>
                      <span>Output</span>
                      <pre className="compiler-code-box">
                        {problem.testCases[0]?.expected ?? ""}
                      </pre>
                    </div>
                  </div>
                </div>

                <div className="compiler-tag-row">
                  {problem.tags.map((tag) => (
                    <span key={tag} className="badge">
                      {tag}
                    </span>
                  ))}
                </div>
              </>
            )}

            {leftTab === "examples" && (
              <div className="compiler-examples-list">
                {problem.testCases.map((tc, index) => (
                  <article className="compiler-example-card" key={tc.name}>
                    <div className="compiler-example-head">
                      <h3>{tc.name}</h3>
                      <button
                        type="button"
                        className="compiler-inline-btn"
                        onClick={() => {
                          setSelectedCase(index);
                          setBottomTab("cases");
                        }}
                      >
                        Load in console
                      </button>
                    </div>
                    <div className="compiler-sample-pair">
                      <div>
                        <span>Input</span>
                        <pre className="compiler-code-box">{tc.input}</pre>
                      </div>
                      <div>
                        <span>Expected Output</span>
                        <pre className="compiler-code-box">{tc.expected}</pre>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {leftTab === "hints" && (
              <div className="compiler-hints-tab">
                <div className="compiler-complexity-grid">
                  <div>
                    <span>Target Time</span>
                    <strong>{problem.timeComplexity}</strong>
                  </div>
                  <div>
                    <span>Target Space</span>
                    <strong>{problem.spaceComplexity}</strong>
                  </div>
                </div>

                <div className="compiler-hint-card">
                  <div className="compiler-example-head">
                    <h3>
                      <Lightbulb size={16} aria-hidden="true" /> Approach hint
                    </h3>
                    <button
                      type="button"
                      className="compiler-inline-btn"
                      onClick={() => setShowHint((visible) => !visible)}
                    >
                      {showHint ? "Hide hint" : "Reveal hint"}
                    </button>
                  </div>
                  {showHint ? (
                    <p>{problem.hint}</p>
                  ) : (
                    <p className="muted">
                      Try solving it on your own first. Click &ldquo;Reveal hint&rdquo; whenever you
                      need a nudge.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="panel compiler-editor-pane" aria-label="Code compiler">
          <div className="compiler-toolbar">
            <label className="compiler-lang-select">
              <span className="sr-only">Programming language</span>
              <select
                className="field"
                value={language}
                onChange={(event) => handleLanguageChange(event.target.value as CodingLanguage)}
                aria-label="Programming language"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {CODING_LANGUAGE_LABELS[lang]}
                  </option>
                ))}
              </select>
            </label>

            <div className="compiler-toolbar-actions">
              <div className="compiler-font-stepper" aria-label="Editor font size">
                <button
                  type="button"
                  onClick={() => setFontSize((size) => Math.max(11, size - 1))}
                  aria-label="Decrease font size"
                >
                  <Minus size={14} aria-hidden="true" />
                </button>
                <span>{fontSize}px</span>
                <button
                  type="button"
                  onClick={() => setFontSize((size) => Math.min(22, size + 1))}
                  aria-label="Increase font size"
                >
                  <Plus size={14} aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                className="btn compiler-tool-btn"
                onClick={() => void copyText("code", code)}
                title="Copy code"
              >
                {copiedId === "code" ? (
                  <>
                    <Check size={14} aria-hidden="true" /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={14} aria-hidden="true" /> Copy
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn compiler-tool-btn"
                onClick={handleReset}
                title="Reset to starter code"
              >
                <RotateCcw size={14} aria-hidden="true" /> Reset
              </button>
            </div>
          </div>

          <div className="compiler-editor-frame">
            <MonacoEditor
              height="100%"
              language={MONACO_LANG[language]}
              theme={editorTheme}
              value={code}
              onChange={(value) => handleCodeChange(value ?? "")}
              onMount={onEditorMount}
              options={{
                fontSize,
                minimap: { enabled: false },
                automaticLayout: true,
                scrollBeyondLastLine: false,
                smoothScrolling: true,
                wordWrap: "on",
                tabSize: 4,
                insertSpaces: true,
                bracketPairColorization: { enabled: true },
                padding: { top: 14, bottom: 14 },
              }}
            />
          </div>

          <div className="compiler-runbar">
            <span className="compiler-shortcut-hint">
              <kbd>Ctrl</kbd>+<kbd>Enter</kbd> sample · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+
              <kbd>Enter</kbd> all tests
            </span>
            <div className="compiler-run-buttons">
              <button
                type="button"
                className="btn"
                disabled={busyMode !== null}
                onClick={() => void runTests(false)}
              >
                <Play size={15} aria-hidden="true" />
                {busyMode === "sample" ? "Running…" : "Run sample"}
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={busyMode !== null}
                onClick={() => void runTests(true)}
              >
                <Play size={15} aria-hidden="true" />
                {busyMode === "all" ? "Running…" : "Run all tests"}
              </button>
            </div>
          </div>

          <div className="compiler-console">
            <div className="compiler-pane-tabs" role="tablist" aria-label="Console">
              <button
                type="button"
                role="tab"
                aria-selected={bottomTab === "cases"}
                className={bottomTab === "cases" ? "active" : ""}
                onClick={() => setBottomTab("cases")}
              >
                Test cases
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={bottomTab === "output"}
                className={bottomTab === "output" ? "active" : ""}
                onClick={() => setBottomTab("output")}
              >
                <Terminal size={14} aria-hidden="true" />
                Output
                {result && (
                  <span
                    className={`compiler-result-count ${
                      result.passed === result.total ? "is-pass" : "is-fail"
                    }`}
                  >
                    {result.passed}/{result.total}
                  </span>
                )}
              </button>
            </div>

            {bottomTab === "cases" ? (
              <div className="compiler-cases-panel">
                <div className="compiler-case-pills" role="tablist" aria-label="Select test case">
                  {testCases.map((tc, index) => {
                    const status = caseStatus(tc.name);
                    return (
                      <button
                        type="button"
                        key={tc.name}
                        role="tab"
                        aria-selected={selectedCase === index}
                        className={`compiler-case-pill${selectedCase === index ? " active" : ""}${
                          status !== "idle" ? ` is-${status}` : ""
                        }`}
                        onClick={() => setSelectedCase(index)}
                      >
                        {status === "passed" && <CheckCircle2 size={13} aria-hidden="true" />}
                        {status === "failed" && <XCircle size={13} aria-hidden="true" />}
                        {tc.name}
                      </button>
                    );
                  })}
                </div>

                <div className="compiler-case-fields">
                  <label>
                    <span>Input (editable)</span>
                    <textarea
                      className="field compiler-mono-input"
                      rows={3}
                      value={activeCase.input}
                      onChange={(event) => {
                        const value = event.target.value;
                        setTestCases((current) =>
                          current.map((item, idx) =>
                            idx === selectedCase ? { ...item, input: value } : item,
                          ),
                        );
                        setResult(undefined);
                      }}
                    />
                  </label>
                  <div className="compiler-expected-field">
                    <span>Expected output</span>
                    <pre className="compiler-code-box">{activeCase.expected}</pre>
                  </div>
                </div>
              </div>
            ) : (
              <div className="compiler-output-panel" role="status" aria-live="polite">
                {busyMode ? (
                  <p className="compiler-output-empty">Executing your code on Judge0…</p>
                ) : error ? (
                  <div className="coding-alert" role="alert">
                    <strong>Execution error</strong>
                    <p>{error}</p>
                  </div>
                ) : result ? (
                  <>
                    <div
                      className={`compiler-summary-banner ${
                        result.passed === result.total ? "is-pass" : "is-fail"
                      }`}
                    >
                      {result.passed === result.total ? (
                        <CheckCircle2 size={17} aria-hidden="true" />
                      ) : (
                        <XCircle size={17} aria-hidden="true" />
                      )}
                      <span>
                        {result.passed === result.total
                          ? `Accepted! Passed all ${result.total} test ${
                              result.total === 1 ? "case" : "cases"
                            }.`
                          : `Passed ${result.passed} of ${result.total} test cases. Check the output below.`}
                      </span>
                    </div>

                    <div className="compiler-result-list">
                      {result.results.map((item, index) => {
                        const caseName = resultNames[index] ?? `Test ${index + 1}`;
                        const expected =
                          testCases.find((tc) => tc.name === caseName)?.expected ?? "";
                        return (
                          <article
                            key={caseName}
                            className={`compiler-result-card ${item.passed ? "is-pass" : "is-fail"}`}
                          >
                            <div className="compiler-result-head">
                              <strong>
                                {item.passed ? (
                                  <CheckCircle2 size={15} aria-hidden="true" />
                                ) : (
                                  <XCircle size={15} aria-hidden="true" />
                                )}
                                {caseName}: {item.passed ? "Passed" : item.status.replaceAll("_", " ")}
                              </strong>
                              <span className="compiler-result-metrics">
                                {typeof item.timeMs === "number" ? `${item.timeMs} ms` : ""}
                                {typeof item.memoryKb === "number"
                                  ? ` · ${Math.round(item.memoryKb / 1024)} MB`
                                  : ""}
                              </span>
                            </div>

                            {item.compileOutput && (
                              <pre className="compiler-code-box is-error">{item.compileOutput}</pre>
                            )}
                            {item.stderr && (
                              <pre className="compiler-code-box is-error">{item.stderr}</pre>
                            )}
                            {!item.compileOutput && !item.stderr && (
                              <div className="compiler-sample-pair">
                                <div>
                                  <span>Your output</span>
                                  <pre className="compiler-code-box">
                                    {item.stdout.trim() || "(empty output)"}
                                  </pre>
                                </div>
                                <div>
                                  <span>Expected output</span>
                                  <pre className="compiler-code-box">{expected}</pre>
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p className="compiler-output-empty">
                    Run your code with <strong>Run sample</strong> or{" "}
                    <strong>Run all tests</strong> to see results here.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
