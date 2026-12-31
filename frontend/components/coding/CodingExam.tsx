"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, CheckCircle2, CircleAlert, Clock3, Code2, Expand, Play, Send, ShieldAlert, TimerReset, WandSparkles } from "lucide-react";
import { codingRequest, codingSend, CODING_LANGUAGE_LABELS, type CodingAttempt, type CodingLanguage, type ProctoringEvent, type RunResult, type SubmitResult } from "@/lib/coding-assessment";
import { discardPreflightStream, takePreflightStream } from "@/lib/coding-proctoring";
import {
  EDITOR_FONTS,
  EDITOR_THEMES,
  ensureCodingFontsLoaded,
  getEditorFont,
  loadEditorPrefs,
  registerCustomMonacoThemes,
  saveEditorPrefs,
  type EditorFontId,
  type EditorThemeId,
} from "@/lib/editor-preferences";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <div className="coding-editor-loading" role="status">Loading code editor…</div>,
});

type FaceState = "loading" | "visible" | "missing" | "multiple" | "unavailable";
type ConsoleTab = "output" | "errors" | "submission";
type EventKind = "visibility_hidden" | "visibility_visible" | "window_blur" | "window_focus" | "fullscreen_exit" | "camera_connected" | "camera_reconnected" | "camera_disconnected" | "camera_permission_denied" | "camera_error" | "face_missing" | "multiple_faces" | "copy" | "paste" | "context_menu";

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function CodingExam({ assessmentId, attemptId }: { assessmentId: string; attemptId: string }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState<CodingAttempt>();
  const [questionIndex, setQuestionIndex] = useState(0);
  const [language, setLanguage] = useState<CodingLanguage>("python");
  const [code, setCode] = useState("");
  const [stdin, setStdin] = useState("");
  const [fontId, setFontId] = useState<EditorFontId>("jetbrains-mono");
  const [fontSize, setFontSize] = useState(14);
  const [editorTheme, setEditorTheme] = useState<EditorThemeId>("vs-dark");
  const [examSplit, setExamSplit] = useState(29);
  const [examResizing, setExamResizing] = useState(false);
  const monacoRef = useRef<typeof import("monaco-editor") | null>(null);
  const examGridRef = useRef<HTMLDivElement>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream>();
  const [cameraStatus, setCameraStatus] = useState("Connecting camera…");
  const [faceState, setFaceState] = useState<FaceState>("loading");
  const [remaining, setRemaining] = useState(0);
  const [runResult, setRunResult] = useState<RunResult>();
  const [submitResult, setSubmitResult] = useState<SubmitResult>();
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>("output");
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [eventCount, setEventCount] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const editor = useRef<import("monaco-editor").editor.IStandaloneCodeEditor | null>(null);
  const actionLock = useRef(false);
  const finishLock = useRef(false);
  const eventTimes = useRef(new Map<string, number>());
  const lastFaceEvent = useRef<FaceState>("loading");
  const latestActions = useRef<{ run: () => void; submit: () => void }>({ run: () => {}, submit: () => {} });
  const question = attempt?.questions[questionIndex];
  const activeFont = getEditorFont(fontId);

  useEffect(() => {
    const prefs = loadEditorPrefs();
    queueMicrotask(() => {
      setFontId(prefs.fontId);
      setFontSize(prefs.fontSize);
      setEditorTheme(prefs.themeId);
    });
    ensureCodingFontsLoaded(() => monacoRef.current?.editor.remeasureFonts());
  }, []);

  useEffect(() => {
    let active = true;
    codingRequest<CodingAttempt>(`coding-assessments/${assessmentId}/attempt`)
      .then((data) => {
        if (!active) return;
        setAttempt(data);
        setRemaining(Math.max(0, Math.ceil((Date.parse(data.expiresAt) - Date.parse(data.serverNow)) / 1000)));
        setFinished(data.status !== "in_progress");
        setLanguage(data.questions[0]?.latestSubmission?.language ?? data.assessment.supportedLanguages[0] ?? "python");
      })
      .catch((reason) => active && setError(reason instanceof Error ? reason.message : "Could not load this attempt"));
    return () => {
      active = false;
    };
  }, [assessmentId]);

  const reportEvent = useCallback((eventType: EventKind, severity: ProctoringEvent["severity"], details: Record<string, string | number | boolean> = {}) => {
    if (!attempt || finished) return;
    const now = Date.now();
    const previous = eventTimes.current.get(eventType) ?? 0;
    if (now - previous < (eventType === "face_missing" || eventType === "multiple_faces" ? 12_000 : 2500)) return;
    eventTimes.current.set(eventType, now);
    setEventCount((count) => count + 1);
    if (severity !== "info") {
      const message = eventType.replaceAll("_", " ");
      setWarnings((current) => [message, ...current].slice(0, 3));
    }
    void codingSend("proctoring/events", {
      assessmentId,
      attemptId,
      eventType,
      severity,
      details,
      occurredAt: new Date().toISOString(),
    }).catch(() => {});
  }, [assessmentId, attempt, attemptId, finished]);

  const finishAttempt = useCallback(async (automatic = false) => {
    if (!attempt || finishLock.current) return;
    finishLock.current = true;
    setFinishing(true);
    setError("");
    try {
      const result = await codingSend<CodingAttempt>(`coding-assessments/${assessmentId}/finish`, { attemptId });
      setAttempt(result);
      setFinished(true);
      if (cameraStream) discardPreflightStream(cameraStream);
      setCameraStream(undefined);
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
      if (automatic) setWarnings((current) => ["time expired; assessment submitted", ...current].slice(0, 3));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not finish the assessment");
      finishLock.current = false;
      setFinishing(false);
    }
  }, [assessmentId, attempt, attemptId, cameraStream]);

  useEffect(() => {
    if (!attempt || finished) return;
    const deadline = Date.parse(attempt.expiresAt);
    const update = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) void finishAttempt(true);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [attempt, finished, finishAttempt]);

  useEffect(() => {
    if (!attempt || finished) return;
    const visibility = () => reportEvent(document.hidden ? "visibility_hidden" : "visibility_visible", document.hidden ? "warning" : "info");
    const blur = () => reportEvent("window_blur", "warning");
    const focus = () => reportEvent("window_focus", "info");
    const fullscreenChange = () => {
      const nowFullscreen = !!document.fullscreenElement;
      setFullscreen(nowFullscreen);
      if (!nowFullscreen) reportEvent("fullscreen_exit", "warning");
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    document.addEventListener("fullscreenchange", fullscreenChange);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
      document.removeEventListener("fullscreenchange", fullscreenChange);
    };
  }, [attempt, finished, reportEvent]);

  useEffect(() => {
    if (!attempt || finished) return;
    let stream = takePreflightStream();
    let disposed = false;
    if (stream && stream.getVideoTracks().some((track) => track.readyState === "live")) {
      const activeStream = stream;
      queueMicrotask(() => {
        if (disposed) return;
        setCameraStream(activeStream);
        setCameraStatus("Connected");
        reportEvent("camera_connected", "info");
      });
    } else {
      void navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user" }, audio: false })
        .then((activeStream) => {
          if (disposed) {
            activeStream.getTracks().forEach((track) => track.stop());
            return;
          }
          stream = activeStream;
          setCameraStream(activeStream);
          setCameraStatus("Connected");
          reportEvent("camera_connected", "info");
        })
        .catch((reason: unknown) => {
          if (disposed) return;
          setCameraStatus("Permission required");
          reportEvent(reason instanceof Error && reason.name === "NotAllowedError" ? "camera_permission_denied" : "camera_error", "high");
        });
    }
    return () => {
      disposed = true;
    };
  }, [attempt, finished, reportEvent]);

  useEffect(() => {
    if (!cameraStream || !video.current) return;
    const element = video.current;
    element.srcObject = cameraStream;
    void element.play().catch(() => undefined);
    const track = cameraStream.getVideoTracks()[0];
    if (!track) return;
    const ended = () => {
      setCameraStatus("Disconnected");
      setFaceState("unavailable");
      reportEvent("camera_disconnected", "high");
    };
    const muted = () => {
      setCameraStatus("Interrupted");
      reportEvent("camera_disconnected", "high", { track: "muted" });
    };
    const unmuted = () => {
      setCameraStatus("Connected");
      reportEvent("camera_reconnected", "info");
    };
    track.addEventListener("ended", ended);
    track.addEventListener("mute", muted);
    track.addEventListener("unmute", unmuted);
    return () => {
      track.removeEventListener("ended", ended);
      track.removeEventListener("mute", muted);
      track.removeEventListener("unmute", unmuted);
    };
  }, [cameraStream, reportEvent]);

  useEffect(() => {
    if (!cameraStream || !video.current || finished) return;
    let disposed = false;
    let detector: import("@mediapipe/tasks-vision").FaceDetector | undefined;
    let frame = 0;
    async function startDetection() {
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const files = await vision.FilesetResolver.forVisionTasks(
          process.env.NEXT_PUBLIC_MEDIAPIPE_WASM_URL ?? "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm",
        );
        detector = await vision.FaceDetector.createFromOptions(files, {
          baseOptions: {
            modelAssetPath: process.env.NEXT_PUBLIC_FACE_MODEL_URL ?? "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          minDetectionConfidence: 0.55,
        });
        if (disposed) {
          detector.close();
          return;
        }
        const detect = () => {
          if (disposed || !detector || !video.current || video.current.readyState < 2) return;
          const videoElement = video.current;
          if (!videoElement) return;
          const count = detector.detectForVideo(videoElement, performance.now()).detections.length;
          const state: FaceState = count === 0 ? "missing" : count > 1 ? "multiple" : "visible";
          setFaceState(state);
          if (state !== lastFaceEvent.current) {
            if (state === "missing") reportEvent("face_missing", "warning", { visibleFaces: count });
            if (state === "multiple") reportEvent("multiple_faces", "high", { visibleFaces: count });
            lastFaceEvent.current = state;
          }
        };
        detect();
        frame = window.setInterval(detect, 1500);
      } catch {
        if (!disposed) setFaceState("unavailable");
      }
    }
    void startDetection();
    return () => {
      disposed = true;
      window.clearInterval(frame);
      detector?.close();
    };
  }, [cameraStream, finished, reportEvent]);

  useEffect(() => {
    if (!attempt || !question) return;
    const storedLanguage = question.latestSubmission?.language;
    const nextLanguage = storedLanguage && attempt.assessment.supportedLanguages.includes(storedLanguage)
      ? storedLanguage
      : attempt.assessment.supportedLanguages.includes(language) ? language : attempt.assessment.supportedLanguages[0] ?? "python";
    const storedCode = window.localStorage.getItem(`coding:${attempt.id}:${question.id}:${nextLanguage}`);
    // Question changes synchronously replace editor content and its language.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLanguage(nextLanguage);
    setCode(question.latestSubmission?.sourceCode ?? storedCode ?? question.starterCode[nextLanguage] ?? "");
    setStdin(question.sampleInput);
    setRunResult(undefined);
    setSubmitResult(undefined);
    setConsoleTab("output");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt?.id, question?.id]);

  useEffect(() => {
    if (attempt && question) window.localStorage.setItem(`coding:${attempt.id}:${question.id}:${language}`, code);
  }, [attempt, code, language, question]);

  const runCode = useCallback(async (currentCode = code) => {
    if (!attempt || !question || actionLock.current || finished) return;
    actionLock.current = true;
    setRunning(true);
    setError("");
    setSubmitResult(undefined);
    setConsoleTab("output");
    try {
      setRunResult(await codingSend<RunResult>(`coding-questions/${question.id}/run`, {
        attemptId: attempt.id,
        language,
        sourceCode: currentCode,
        stdin,
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Code execution failed");
    } finally {
      actionLock.current = false;
      setRunning(false);
    }
  }, [attempt, code, finished, language, question, stdin]);

  const submitCode = useCallback(async (currentCode = code) => {
    if (!attempt || !question || actionLock.current || finished) return;
    actionLock.current = true;
    setSubmitting(true);
    setError("");
    setRunResult(undefined);
    setConsoleTab("submission");
    try {
      setSubmitResult(await codingSend<SubmitResult>(`coding-questions/${question.id}/submit`, {
        attemptId: attempt.id,
        language,
        sourceCode: currentCode,
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Code submission failed");
      setConsoleTab("errors");
    } finally {
      actionLock.current = false;
      setSubmitting(false);
    }
  }, [attempt, code, finished, language, question]);

  useEffect(() => {
    latestActions.current = { run: () => void runCode(), submit: () => void submitCode() };
  }, [runCode, submitCode]);

  function onEditorMount(instance: import("monaco-editor").editor.IStandaloneCodeEditor, monaco: typeof import("monaco-editor")) {
    editor.current = instance;
    monacoRef.current = monaco;
    ensureCodingFontsLoaded(() => monaco.editor.remeasureFonts());
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => latestActions.current.run());
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => latestActions.current.submit());
  }

  function chooseLanguage(event: ChangeEvent<HTMLSelectElement>) {
    if (!attempt || !question) return;
    window.localStorage.setItem(`coding:${attempt.id}:${question.id}:${language}`, code);
    const nextLanguage = event.target.value as CodingLanguage;
    setLanguage(nextLanguage);
    setCode(question.latestSubmission?.language === nextLanguage
      ? question.latestSubmission.sourceCode
      : window.localStorage.getItem(`coding:${attempt.id}:${question.id}:${nextLanguage}`) ?? question.starterCode[nextLanguage] ?? "");
    setRunResult(undefined);
    setSubmitResult(undefined);
  }

  function requestFullscreenAgain() {
    void document.documentElement.requestFullscreen().catch(() => setError("Fullscreen could not be enabled by this browser."));
  }

  function trackCopy() {
    reportEvent("copy", "warning", { area: "assessment" });
  }
  function trackPaste() {
    reportEvent("paste", "warning", { area: "assessment" });
  }
  function trackContextMenu(event: React.MouseEvent<HTMLDivElement>) {
    event.preventDefault();
    reportEvent("context_menu", "warning", { area: "assessment" });
  }

  if (error && !attempt) {
    return <section className="panel pad coding-error-panel" role="alert"><h1>Unable to open coding attempt</h1><p>{error}</p><Link className="btn" href="/coding-assessment">Back to assessments</Link></section>;
  }
  if (!attempt) return <div className="panel pad coding-loading" role="status">Loading assessment workspace…</div>;
  if (!question) return <section className="panel pad" role="alert">This assessment has no available questions.</section>;

  const consoleText = consoleTab === "errors"
    ? error || runResult?.compileOutput || runResult?.stderr || submitResult?.compileOutput || "No errors."
    : consoleTab === "submission"
      ? submitResult
        ? `${submitResult.status.replaceAll("_", " ")}\nPassed ${submitResult.passedTestCases} of ${submitResult.totalTestCases} test cases\nMarks: ${submitResult.awardedMarks} / ${submitResult.maxMarks}${submitResult.executionTimeMs ? `\nTime: ${submitResult.executionTimeMs} ms` : ""}${submitResult.memoryKb ? `\nMemory: ${submitResult.memoryKb} KB` : ""}${submitResult.compileOutput ? `\n\n${submitResult.compileOutput}` : ""}`
        : "Submit your solution to see the evaluation summary."
      : runResult
        ? `${runResult.stdout || "(no output)"}${runResult.timeMs ? `\n\nCompleted in ${runResult.timeMs} ms` : ""}`
        : "Run your code to see output here.";

  return (
    <div className="coding-exam-shell" onCopy={trackCopy} onPaste={trackPaste} onContextMenu={trackContextMenu}>
      <div className="coding-exam-topbar">
        <div><span className="coding-exam-top-icon"><Code2 size={18} /></span><div><strong>{attempt.assessment.title}</strong><small>Question {questionIndex + 1} of {attempt.questions.length}</small></div></div>
        <div className={`coding-exam-timer${remaining <= 60 ? " is-urgent" : ""}`} role="timer" aria-live="off"><Clock3 size={17} /><span>{formatTime(remaining)}</span></div>
        <button className="btn coding-finish-button" type="button" onClick={() => { if (window.confirm("Submit and finish this assessment? You cannot edit code after finishing.")) void finishAttempt(); }} disabled={finished || finishing}>{finished ? "Submitted" : finishing ? "Submitting…" : "Finish assessment"}</button>
      </div>

      <div
        ref={examGridRef}
        className={`coding-exam-grid${examResizing ? " is-resizing" : ""}`}
        style={{ "--exam-left-width": `${examSplit}%` } as React.CSSProperties}
      >
        <aside className="coding-question-panel panel" aria-label="Coding question" data-lenis-prevent>
          <div className="coding-question-nav">
            {attempt.questions.map((item, index) => <button type="button" className={index === questionIndex ? "is-current" : ""} key={item.id} aria-current={index === questionIndex ? "step" : undefined} onClick={() => setQuestionIndex(index)}>{index + 1}</button>)}
          </div>
          <div className="coding-question-body">
            <div className="coding-question-meta"><span className={`coding-difficulty difficulty-${question.difficulty}`}>{question.difficulty}</span><span>{question.marks} marks</span></div>
            <h1>{question.title}</h1>
            <div className="coding-problem-statement">{question.statement.split("\n").map((line, index) => <p key={index}>{line || " "}</p>)}</div>
            {question.inputFormat && <section className="coding-problem-section"><h2>Input Format</h2><p>{question.inputFormat}</p></section>}
            {question.outputFormat && <section className="coding-problem-section"><h2>Output Format</h2><p>{question.outputFormat}</p></section>}
            {question.constraints && <section className="coding-problem-section"><h2>Constraints</h2><pre>{question.constraints}</pre></section>}
            <section className="coding-sample-section"><h2>Sample Input</h2><pre>{question.sampleInput || "(empty)"}</pre><h2>Sample Output</h2><pre>{question.sampleOutput || "(empty)"}</pre></section>
            <div className="coding-question-pager"><button className="btn" type="button" disabled={questionIndex === 0} onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))}>Previous</button><button className="btn" type="button" disabled={questionIndex === attempt.questions.length - 1} onClick={() => setQuestionIndex((index) => Math.min(attempt.questions.length - 1, index + 1))}>Next question</button></div>
          </div>
        </aside>

        <div
          className={`compiler-resizer exam-resizer${examResizing ? " is-dragging" : ""}`}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize question and code editor"
          aria-valuemin={20}
          aria-valuemax={55}
          aria-valuenow={Math.round(examSplit)}
          tabIndex={0}
          title="Drag to adjust width · Double-click to reset"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            setExamResizing(true);
          }}
          onPointerMove={(event) => {
            if (!examResizing || !examGridRef.current) return;
            const rect = examGridRef.current.getBoundingClientRect();
            if (rect.width <= 0) return;
            const pct = ((event.clientX - rect.left) / rect.width) * 100;
            setExamSplit(Math.min(55, Math.max(20, pct)));
          }}
          onPointerUp={(event) => {
            if (!examResizing) return;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
            setExamResizing(false);
          }}
          onPointerCancel={() => setExamResizing(false)}
          onDoubleClick={() => setExamSplit(29)}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") setExamSplit((v) => Math.max(20, v - 2));
            if (event.key === "ArrowRight") setExamSplit((v) => Math.min(55, v + 2));
          }}
        >
          <span className="compiler-resizer-grip" aria-hidden="true" />
        </div>

        <section className="coding-editor-panel" aria-label="Code editor" data-lenis-prevent>
          <div className="coding-editor-toolbar">
            <label>Language<select className="field" value={language} onChange={chooseLanguage}>{attempt.assessment.supportedLanguages.map((item) => <option key={item} value={item}>{CODING_LANGUAGE_LABELS[item]}</option>)}</select></label>
            <label>Font<select className="field" value={fontId} onChange={(event) => { const next = event.target.value as EditorFontId; setFontId(next); saveEditorPrefs({ fontId: next, fontSize, themeId: editorTheme, customThemeSelected: true }); window.setTimeout(() => monacoRef.current?.editor.remeasureFonts(), 120); }}>{EDITOR_FONTS.map((font) => <option key={font.id} value={font.id}>{font.label}</option>)}</select></label>
            <label>Theme<select className="field" value={editorTheme} onChange={(event) => { const next = event.target.value as EditorThemeId; setEditorTheme(next); saveEditorPrefs({ fontId, fontSize, themeId: next, customThemeSelected: true }); }}>{EDITOR_THEMES.map((theme) => <option key={theme.id} value={theme.id}>{theme.label}</option>)}</select></label>
            <label className="coding-font-control">Size <input type="range" min={12} max={20} value={fontSize} onChange={(event) => { const next = Number(event.target.value); setFontSize(next); saveEditorPrefs({ fontId, fontSize: next, themeId: editorTheme, customThemeSelected: true }); }} /><span>{fontSize}px</span></label>
            <button className="btn coding-format-button" type="button" onClick={() => void editor.current?.getAction("editor.action.formatDocument")?.run()}><WandSparkles size={15} /> Format</button>
          </div>
          <div className="coding-editor-wrap">
            <MonacoEditor
              height="100%"
              theme={editorTheme}
              beforeMount={registerCustomMonacoThemes}
              language={language === "csharp" ? "csharp" : language}
              value={code}
              onChange={(value) => setCode(value ?? "")}
              onMount={onEditorMount}
              options={{
                automaticLayout: true,
                fontSize,
                fontFamily: activeFont.fontFamily,
                fontLigatures: activeFont.ligatures,
                minimap: { enabled: false },
                lineNumbers: "on",
                scrollBeyondLastLine: false,
                tabSize: 4,
                insertSpaces: true,
                autoIndent: "full",
                formatOnPaste: true,
                formatOnType: language === "javascript" || language === "typescript",
                wordWrap: "on",
                padding: { top: 16, bottom: 16 },
                bracketPairColorization: { enabled: true },
              }}
            />
          </div>
          <div className="coding-stdin-panel"><label htmlFor="coding-stdin">Standard input</label><textarea id="coding-stdin" className="field coding-code-input" rows={3} value={stdin} onChange={(event) => setStdin(event.target.value)} placeholder="Input passed to your program" /></div>
          <div className="coding-run-toolbar"><p><kbd>Ctrl</kbd> + <kbd>Enter</kbd> run · <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Enter</kbd> submit</p><div><button className="btn" type="button" disabled={running || submitting || finished} onClick={() => void runCode()}><Play size={16} /> {running ? "Running…" : "Run code"}</button><button className="btn primary" type="button" disabled={running || submitting || finished} onClick={() => void submitCode()}><Send size={16} /> {submitting ? "Submitting…" : "Submit solution"}</button></div></div>
          <section className="coding-console" aria-label="Execution console">
            <div className="coding-console-tabs"><button type="button" className={consoleTab === "output" ? "active" : ""} onClick={() => setConsoleTab("output")}>Output</button><button type="button" className={consoleTab === "errors" ? "active" : ""} onClick={() => setConsoleTab("errors")}>Errors</button><button type="button" className={consoleTab === "submission" ? "active" : ""} onClick={() => setConsoleTab("submission")}>Submission</button></div>
            <pre className="coding-console-output" role="status" data-lenis-prevent>{consoleText}</pre>
          </section>
        </section>

        <aside className="coding-proctor-panel panel" aria-label="Proctoring status" data-lenis-prevent>
          <div className="coding-proctor-heading"><div><ShieldAlert size={18} /><h2>Proctoring</h2></div><span className="coding-proctor-live"><i /> Live</span></div>
          <div className="coding-camera-preview">
            <video ref={video} autoPlay muted playsInline />
            {!cameraStream && <div className="coding-camera-overlay"><Camera size={22} /><span>Camera preview unavailable</span></div>}
          </div>
          <div className={`coding-camera-status ${cameraStatus === "Connected" ? "is-connected" : "is-warning"}`}><i /> Camera · {cameraStatus}</div>
          <div className={`coding-face-status face-${faceState}`}><i /> Face detection · {faceState === "visible" ? "One face visible" : faceState === "multiple" ? "Multiple faces" : faceState === "missing" ? "No face visible" : faceState === "loading" ? "Starting" : "Unavailable"}</div>
          <div className="coding-proctor-metrics"><span>Activity events</span><strong>{eventCount}</strong></div>
          {warnings.length > 0 && <div className="coding-proctor-warnings" aria-live="polite">{warnings.map((warning, index) => <p key={`${warning}-${index}`}><CircleAlert size={15} /> {warning}</p>)}</div>}
          {!fullscreen && !finished && <button className="btn coding-fullscreen-button" type="button" onClick={requestFullscreenAgain}><Expand size={15} /> Enter fullscreen</button>}
          {fullscreen && <p className="coding-fullscreen-state"><CheckCircle2 size={15} /> Fullscreen is active</p>}
          {finished && <div className="coding-finished-card"><CheckCircle2 size={19} /><strong>Assessment submitted</strong><span>Score: {attempt.score} / {attempt.maxScore}</span><button className="btn primary" type="button" onClick={() => router.push("/coding-assessment")}>Return to dashboard</button></div>}
        </aside>
      </div>
      {error && <div className="coding-floating-error" role="alert"><CircleAlert size={16} />{error}<button type="button" onClick={() => setError("")}>Dismiss</button></div>}
      {remaining <= 60 && !finished && <div className="coding-time-warning" role="status"><TimerReset size={16} /> {remaining === 0 ? "Time expired. Submitting assessment…" : `${remaining} seconds remaining`}</div>}
    </div>
  );
}
