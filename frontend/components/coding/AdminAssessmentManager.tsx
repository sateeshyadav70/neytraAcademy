"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Clock3, Download, Plus, ShieldCheck, Trash2 } from "lucide-react";
import {
  CODING_ADMIN_TOKEN_KEY,
  CODING_LANGUAGE_LABELS,
  codingRequest,
  codingSend,
  downloadCodingCsv,
  failure,
  type AssessmentDetail,
  type CodingLanguage,
  type CodingQuestion,
  type MonitorRow,
  type ProctoringEvent,
  type ResultRow,
  type TestCaseInput,
} from "@/lib/coding-assessment";

const languages = Object.keys(CODING_LANGUAGE_LABELS) as CodingLanguage[];
const newCase = (): TestCaseInput => ({ input: "", expectedOutput: "", isHidden: true });

function QuestionForm({
  assessmentId,
  initial,
  token,
  onSaved,
}: {
  assessmentId: string;
  initial?: CodingQuestion;
  token: string;
  onSaved: (assessment: AssessmentDetail) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [statement, setStatement] = useState(initial?.statement ?? "");
  const [difficulty, setDifficulty] = useState<CodingQuestion["difficulty"]>(initial?.difficulty ?? "easy");
  const [inputFormat, setInputFormat] = useState(initial?.inputFormat ?? "");
  const [outputFormat, setOutputFormat] = useState(initial?.outputFormat ?? "");
  const [constraints, setConstraints] = useState(initial?.constraints ?? "");
  const [sampleInput, setSampleInput] = useState(initial?.sampleInput ?? "");
  const [sampleOutput, setSampleOutput] = useState(initial?.sampleOutput ?? "");
  const [marks, setMarks] = useState(initial?.marks ?? 10);
  const [testCases, setTestCases] = useState<TestCaseInput[]>(
    initial?.testCases?.map(({ input, expectedOutput, isHidden }) => ({ input, expectedOutput, isHidden })) ?? [
      { input: "", expectedOutput: "", isHidden: false },
    ],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function changeCase(index: number, patch: Partial<TestCaseInput>) {
    setTestCases((current) => current.map((item, position) => position === index ? { ...item, ...patch } : item));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const body = {
        title,
        statement,
        difficulty,
        inputFormat,
        outputFormat,
        constraints,
        sampleInput,
        sampleOutput,
        marks,
        testCases,
      };
      const data = initial
        ? await codingSend<AssessmentDetail>(`coding-questions/${initial.id}`, body, "PUT", token)
        : await codingSend<AssessmentDetail>(`coding-assessments/${assessmentId}/questions`, body, "POST", token);
      onSaved(data);
    } catch (reason) {
      setError(failure(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="coding-question-form" onSubmit={save}>
      <div className="coding-form-grid">
        <label className="coding-field-label coding-field-wide">Question title<input className="field" value={title} minLength={3} maxLength={180} onChange={(event) => setTitle(event.target.value)} required /></label>
        <label className="coding-field-label">Difficulty<select className="field" value={difficulty} onChange={(event) => setDifficulty(event.target.value as CodingQuestion["difficulty"])}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
        <label className="coding-field-label">Marks<input className="field" type="number" min={1} max={1000} value={marks} onChange={(event) => setMarks(Number(event.target.value))} required /></label>
        <label className="coding-field-label coding-field-wide">Problem statement<textarea className="field" rows={7} value={statement} minLength={10} maxLength={20000} onChange={(event) => setStatement(event.target.value)} required /></label>
        <label className="coding-field-label">Input format<textarea className="field" rows={3} value={inputFormat} onChange={(event) => setInputFormat(event.target.value)} /></label>
        <label className="coding-field-label">Output format<textarea className="field" rows={3} value={outputFormat} onChange={(event) => setOutputFormat(event.target.value)} /></label>
        <label className="coding-field-label coding-field-wide">Constraints<textarea className="field" rows={2} value={constraints} onChange={(event) => setConstraints(event.target.value)} /></label>
        <label className="coding-field-label">Sample input<textarea className="field coding-code-input" rows={3} value={sampleInput} onChange={(event) => setSampleInput(event.target.value)} /></label>
        <label className="coding-field-label">Sample output<textarea className="field coding-code-input" rows={3} value={sampleOutput} onChange={(event) => setSampleOutput(event.target.value)} /></label>
      </div>
      <div className="coding-testcase-editor-heading">
        <div><h3>Evaluation test cases</h3><p className="muted text-sm">Public cases are visible to students. Hidden cases remain server-only.</p></div>
        <button className="btn" type="button" onClick={() => setTestCases((current) => [...current, newCase()])}><Plus size={15} /> Add case</button>
      </div>
      <div className="coding-testcase-editor-list">
        {testCases.map((testCase, index) => (
          <fieldset className="coding-testcase-edit" key={index}>
            <legend>Case {index + 1} · {testCase.isHidden ? "Hidden" : "Public"}</legend>
            <label className="coding-field-label">Input<textarea className="field coding-code-input" rows={3} value={testCase.input} onChange={(event) => changeCase(index, { input: event.target.value })} /></label>
            <label className="coding-field-label">Expected output<textarea className="field coding-code-input" rows={3} value={testCase.expectedOutput} onChange={(event) => changeCase(index, { expectedOutput: event.target.value })} /></label>
            <label className="coding-checkbox"><input type="checkbox" checked={testCase.isHidden} onChange={(event) => changeCase(index, { isHidden: event.target.checked })} /> Hidden from students</label>
            {testCases.length > 1 && <button type="button" className="coding-icon-danger" aria-label={`Remove case ${index + 1}`} onClick={() => setTestCases((current) => current.filter((_, position) => position !== index))}><Trash2 size={16} /></button>}
          </fieldset>
        ))}
      </div>
      {error && <p role="alert" className="coding-alert">{error}</p>}
      <button className="btn primary" type="submit" disabled={busy}>{busy ? "Saving question…" : initial ? "Save question" : "Add question"}</button>
    </form>
  );
}

export function AdminAssessmentManager({ assessmentId }: { assessmentId: string }) {
  const [token, setToken] = useState("");
  const [assessment, setAssessment] = useState<AssessmentDetail>();
  const [monitor, setMonitor] = useState<MonitorRow[]>([]);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [events, setEvents] = useState<ProctoringEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [supportedLanguages, setSupportedLanguages] = useState<CodingLanguage[]>([]);

  useEffect(() => {
    queueMicrotask(() => {
      const stored = window.sessionStorage.getItem(CODING_ADMIN_TOKEN_KEY);
      if (stored) setToken(stored);
      else setLoading(false);
    });
  }, []);

  const loadLive = useCallback(async (activeToken: string) => {
    const [active, resultRows, eventRows] = await Promise.all([
      codingRequest<MonitorRow[]>(`coding-assessments/${assessmentId}/monitor?limit=100`, activeToken),
      codingRequest<ResultRow[]>(`coding-assessments/${assessmentId}/results?limit=100`, activeToken),
      codingRequest<ProctoringEvent[]>(`proctoring/assessments/${assessmentId}/events?limit=40`, activeToken),
    ]);
    setMonitor(active);
    setResults(resultRows);
    setEvents(eventRows);
  }, [assessmentId]);

  const loadAssessment = useCallback(async (activeToken: string) => {
    const item = await codingRequest<AssessmentDetail>(`coding-assessments/${assessmentId}`, activeToken);
    setAssessment(item);
    setTitle(item.title);
    setDescription(item.description);
    setDurationMinutes(Math.round(item.durationSeconds / 60));
    setSupportedLanguages(item.supportedLanguages);
  }, [assessmentId]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    queueMicrotask(() => active && setLoading(true));
    queueMicrotask(() => {
      if (!active) return;
      void Promise.all([loadAssessment(token), loadLive(token)])
        .catch((reason) => active && setError(failure(reason)))
        .finally(() => active && setLoading(false));
    });
    const timer = window.setInterval(() => {
      void loadLive(token).catch((reason) => active && setError(failure(reason)));
    }, 6000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [token, loadAssessment, loadLive]);

  async function saveAssessment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || saving || !assessment) return;
    setSaving(true);
    setError("");
    try {
      const item = await codingSend<AssessmentDetail>(`coding-assessments/${assessment.id}`, {
        title,
        description,
        durationMinutes,
        supportedLanguages,
      }, "PUT", token);
      setAssessment(item);
      setNotice("Assessment settings saved.");
    } catch (reason) {
      setError(failure(reason));
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    if (!token || !assessment || saving) return;
    setSaving(true);
    setError("");
    try {
      const item = await codingSend<AssessmentDetail>(`coding-assessments/${assessment.id}/publish`, {
        published: assessment.status !== "published",
      }, "PATCH", token);
      setAssessment(item);
      setNotice(item.status === "published" ? "Assessment is now published." : "Assessment unpublished.");
    } catch (reason) {
      setError(failure(reason));
    } finally {
      setSaving(false);
    }
  }

  async function deleteQuestion(question: CodingQuestion) {
    if (!token || !assessment || saving || !window.confirm(`Remove “${question.title}” from this draft?`)) return;
    setSaving(true);
    try {
      const item = await codingSend<AssessmentDetail>(`coding-questions/${question.id}`, {}, "DELETE", token);
      setAssessment(item);
      setNotice("Question removed from draft.");
    } catch (reason) {
      setError(failure(reason));
    } finally {
      setSaving(false);
    }
  }

  function toggleLanguage(language: CodingLanguage) {
    setSupportedLanguages((current) => current.includes(language)
      ? current.length > 1 ? current.filter((item) => item !== language) : current
      : [...current, language]);
  }

  async function exportCsv() {
    if (!token || !assessment) return;
    try {
      await downloadCodingCsv(`coding-assessments/${assessment.id}/results/export`, token);
    } catch (reason) {
      setError(failure(reason));
    }
  }

  if (!token && !loading) {
    return <section className="panel pad coding-admin-locked"><ShieldCheck size={25} /><h1>Instructor access required</h1><p>Open instructor tools from the Coding Assessment dashboard using the deployment token.</p><Link className="btn primary" href="/coding-assessment">Back to assessments</Link></section>;
  }
  if (loading) return <div className="panel pad coding-loading" role="status">Loading assessment management…</div>;
  if (!assessment) return <div className="panel pad" role="alert">{error || "Assessment not found"}</div>;

  return (
    <div className="coding-manage-page">
      <Link className="coding-back-link" href="/coding-assessment"><ArrowLeft size={16} /> Assessment library</Link>
      {error && <p className="coding-alert" role="alert">{error}</p>}
      {notice && <p className="coding-notice" role="status">{notice}</p>}
      <header className="coding-manage-heading">
        <div><span className={`coding-status-pill ${assessment.status === "published" ? "is-published" : "is-draft"}`}>{assessment.status}</span><h1>{assessment.title}</h1><p className="muted">Manage assessment settings, questions, live attempts and results.</p></div>
        <button className="btn primary" type="button" onClick={() => void publish()} disabled={saving || (assessment.status !== "published" && assessment.questions.length === 0)}>{saving ? "Saving…" : assessment.status === "published" ? "Unpublish" : "Publish assessment"}</button>
      </header>

      <section className="panel pad coding-settings-panel">
        <h2>Assessment settings</h2>
        <form className="coding-question-form" onSubmit={saveAssessment}>
          <div className="coding-form-grid">
            <label className="coding-field-label coding-field-wide">Title<input className="field" value={title} minLength={3} maxLength={180} onChange={(event) => setTitle(event.target.value)} required /></label>
            <label className="coding-field-label">Duration in minutes<input className="field" type="number" min={1} max={360} value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value))} required /></label>
            <label className="coding-field-label coding-field-wide">Description<textarea className="field" rows={3} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
          </div>
          <fieldset className="coding-language-options"><legend>Allowed languages</legend><div>{languages.map((language) => <label key={language}><input type="checkbox" checked={supportedLanguages.includes(language)} onChange={() => toggleLanguage(language)} />{CODING_LANGUAGE_LABELS[language]}</label>)}</div></fieldset>
          <button className="btn" type="submit" disabled={saving}>Save settings</button>
        </form>
      </section>

      <section className="panel pad coding-question-management">
        <div className="coding-section-heading"><div><h2>Questions</h2><p className="muted">{assessment.questions.length} questions · {assessment.maxScore} maximum marks</p></div><span className="coding-setting-icon"><Plus size={18} /></span></div>
        {assessment.status === "draft" ? <details className="coding-add-question"><summary><Plus size={16} /> Add coding question</summary><QuestionForm assessmentId={assessment.id} token={token} onSaved={(next) => { setAssessment(next); setNotice("Question added."); }} /></details> : <p className="coding-inline-hint">Unpublish this assessment to edit its questions and test cases.</p>}
        <div className="coding-question-list">
              {assessment.questions.map((question, index) => (
            <article className="coding-question-admin-card" key={question.id}>
              <div className="coding-question-admin-summary"><span className="coding-question-number">{index + 1}</span><div><h3>{question.title}</h3><p className="muted">{question.difficulty} · {question.marks} marks · {question.testCases?.filter((item) => !item.isHidden).length ?? 0} public / {question.testCases?.filter((item) => item.isHidden).length ?? 0} hidden cases</p></div></div>
              {assessment.status === "draft" && <div className="coding-question-admin-actions"><details><summary>Edit</summary><QuestionForm key={`${question.id}:${question.title}`} assessmentId={assessment.id} initial={question} token={token} onSaved={(next) => { setAssessment(next); setNotice("Question updated."); }} /></details><button className="coding-icon-danger" type="button" aria-label={`Delete ${question.title}`} onClick={() => void deleteQuestion(question)} disabled={saving}><Trash2 size={16} /></button></div>}
            </article>
          ))}
          {!assessment.questions.length && <p className="coding-inline-hint">Add a question and at least one test case before publishing.</p>}
        </div>
      </section>

      <section className="panel pad coding-monitor-panel">
        <div className="coding-section-heading"><div><h2>Live monitoring</h2><p className="muted">Refreshes every six seconds. Browser activity events need instructor review.</p></div><span className="coding-live-indicator"><i /> Live</span></div>
        {monitor.length ? <div className="coding-table-scroll"><table className="coding-data-table"><thead><tr><th>Student</th><th>Status</th><th>Started</th><th>Remaining</th><th>Camera</th><th>Events</th><th>Score</th></tr></thead><tbody>{monitor.map((row) => <tr key={row.id}><td>{row.studentLabel}</td><td><span className={`coding-status-pill ${row.status === "in_progress" ? "is-live" : "is-draft"}`}>{row.status.replaceAll("_", " ")}</span></td><td>{new Date(row.startedAt).toLocaleString()}</td><td>{row.status === "in_progress" ? `${Math.floor(row.remainingSeconds / 60)}:${String(row.remainingSeconds % 60).padStart(2, "0")}` : "—"}</td><td>{row.cameraStatus ?? "Unknown"}</td><td>{row.suspiciousEvents}</td><td>{row.score} / {row.maxScore}</td></tr>)}</tbody></table></div> : <p className="coding-inline-hint">No student attempts yet.</p>}
      </section>

      <section className="panel pad coding-monitor-panel">
        <div className="coding-section-heading"><div><h2>Results</h2><p className="muted">Code submission history is retained; this view summarizes the latest result per question.</p></div><button className="btn" type="button" onClick={() => void exportCsv()}><Download size={16} /> Export CSV</button></div>
        {results.length ? <div className="coding-table-scroll"><table className="coding-data-table"><thead><tr><th>Student</th><th>Attempt</th><th>Score</th><th>Questions</th><th>Test cases</th><th>Execution errors</th><th>Submitted</th></tr></thead><tbody>{results.map((row) => <tr key={row.id}><td>{row.studentLabel}</td><td>{row.status.replaceAll("_", " ")}</td><td>{row.score} / {row.maxScore}</td><td>{row.questionsAttempted}</td><td>{row.testCasesPassed} / {row.testCasesTotal}</td><td>{row.executionErrors}</td><td>{row.submittedAt ? new Date(row.submittedAt).toLocaleString() : "—"}</td></tr>)}</tbody></table></div> : <p className="coding-inline-hint">Results appear after students start submitting code.</p>}
      </section>

      <section className="panel pad coding-event-panel">
        <div className="coding-section-heading"><div><h2>Proctoring activity</h2><p className="muted">Events are recorded as metadata and are not automatic disqualifications.</p></div><Clock3 size={18} /></div>
        {events.length ? <div className="coding-table-scroll"><table className="coding-data-table"><thead><tr><th>Student</th><th>Event</th><th>Severity</th><th>Time</th><th>Details</th></tr></thead><tbody>{events.map((event) => <tr key={event.id}><td>{event.studentLabel}</td><td>{event.eventType.replaceAll("_", " ")}</td><td><span className={`coding-severity severity-${event.severity}`}>{event.severity}</span></td><td>{new Date(event.occurredAt).toLocaleString()}</td><td>{Object.entries(event.details).map(([key, value]) => `${key}: ${value}`).join(" · ") || "—"}</td></tr>)}</tbody></table></div> : <p className="coding-inline-hint">No browser activity events recorded.</p>}
      </section>
    </div>
  );
}
