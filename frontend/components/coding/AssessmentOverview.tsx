"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, CheckCircle2, Clock3, Code2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { codingRequest, codingSend, failure, CODING_LANGUAGE_LABELS, type AssessmentDetail } from "@/lib/coding-assessment";
import { discardPreflightStream, keepPreflightStream } from "@/lib/coding-proctoring";

export function AssessmentOverview({ assessmentId }: { assessmentId: string }) {
  const router = useRouter();
  const [assessment, setAssessment] = useState<AssessmentDetail>();
  const [loading, setLoading] = useState(true);
  const [cameraStream, setCameraStream] = useState<MediaStream>();
  const [cameraError, setCameraError] = useState("");
  const [consent, setConsent] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const navigatingToAttempt = useRef(false);

  useEffect(() => {
    let active = true;
    codingRequest<AssessmentDetail>(`coding-assessments/${assessmentId}`)
      .then((data) => active && setAssessment(data))
      .catch((reason) => active && setError(failure(reason)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [assessmentId]);

  async function allowCamera() {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("This browser cannot provide camera access. Open the site over HTTPS in a supported browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      setCameraStream(stream);
      keepPreflightStream(stream);
    } catch (reason) {
      setCameraError(reason instanceof Error && reason.name === "NotAllowedError"
        ? "Camera permission was denied. Allow camera access in browser settings to continue."
        : "Camera could not be started. Check that it is connected and available.");
    }
  }

  async function startAssessment() {
    if (!consent || !cameraStream || starting) return;
    setStarting(true);
    setError("");
    try {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        // Fullscreen can be denied by browser settings; the proctor records exits when available.
      }
      const attempt = await codingSend<{ id: string }>(`coding-assessments/${assessmentId}/start`, {});
      navigatingToAttempt.current = true;
      router.push(`/coding-assessment/${assessmentId}/attempt/${attempt.id}`);
    } catch (reason) {
      discardPreflightStream(cameraStream);
      setCameraStream(undefined);
      setError(failure(reason));
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => () => {
    if (cameraStream && !navigatingToAttempt.current) discardPreflightStream(cameraStream);
  }, [cameraStream]);

  if (loading) return <div className="panel pad coding-loading" role="status">Loading assessment overview…</div>;
  if (error && !assessment) return <div className="panel pad" role="alert">{error} <Link href="/coding-assessment">Back to assessments</Link></div>;
  if (!assessment) return null;

  return (
    <div className="coding-overview">
      <Link className="coding-back-link" href="/coding-assessment"><ArrowLeft size={16} /> All assessments</Link>
      <header className="coding-overview-heading">
        <span className="coding-status-pill is-published">Published assessment</span>
        <h1>{assessment.title}</h1>
        <p className="lead">{assessment.description}</p>
      </header>

      <div className="coding-overview-grid">
        <section className="panel pad coding-overview-main">
          <h2>Before you begin</h2>
          <ul className="coding-instructions-list">
            <li>Your server timer starts when you begin and continues if you change tabs.</li>
            <li>Use the built-in editor and run code against the sample input before submitting.</li>
            <li>Browser focus, visibility, fullscreen and camera events are recorded for instructor review.</li>
            <li>A single event does not automatically disqualify an attempt.</li>
          </ul>
          <div className="coding-overview-facts">
            <div><Clock3 size={18} /><strong>{Math.round(assessment.durationSeconds / 60)} minutes</strong><span>server timed</span></div>
            <div><Code2 size={18} /><strong>{assessment.questionCount} questions</strong><span>{assessment.maxScore} marks</span></div>
          </div>
          <h3>Supported languages</h3>
          <div className="coding-language-tags">
            {assessment.supportedLanguages.map((language) => <span key={language}>{CODING_LANGUAGE_LABELS[language]}</span>)}
          </div>
        </section>

        <aside className="panel pad coding-camera-preflight">
          <div className="coding-side-title"><Camera size={19} /><h2>Camera check</h2></div>
          <p className="muted">Allow camera access before starting. Preview video is analyzed in your browser and is never uploaded or recorded.</p>
          {cameraStream ? (
            <div className="coding-preflight-preview">
              <video autoPlay muted playsInline ref={(node) => { if (node) node.srcObject = cameraStream; }} />
              <span><CheckCircle2 size={15} /> Camera connected</span>
            </div>
          ) : (
            <button className="btn" type="button" onClick={() => void allowCamera()}><Camera size={17} /> Check camera</button>
          )}
          {cameraError && <p className="coding-alert" role="alert">{cameraError}</p>}
          <label className="coding-consent">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>I understand that camera and browser activity events will be monitored during this assessment.</span>
          </label>
          <div className="coding-privacy-note"><ShieldAlert size={16} /> Events are evidence for instructor review, not automatic disqualification.</div>
          {error && <p className="coding-alert" role="alert">{error}</p>}
          <button className="btn primary coding-start-button" type="button" disabled={!consent || !cameraStream || starting} onClick={() => void startAssessment()}>
            {starting ? "Starting assessment…" : "Start assessment"}
          </button>
        </aside>
      </div>
    </div>
  );
}
