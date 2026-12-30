"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ClipboardCheck,
  Clock3,
  Code2,
  FlaskConical,
  Search,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import {
  CODING_LANGUAGE_LABELS,
  codingRequest,
  type AssessmentSummary,
} from "@/lib/coding-assessment";
import {
  CODING_PRACTICE_CATEGORIES,
  CODING_PRACTICE_PROBLEMS,
  type PracticeDifficulty,
} from "@/lib/coding-practice-problems";

const DIFFICULTIES: { value: "all" | PracticeDifficulty; label: string }[] = [
  { value: "all", label: "All levels" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

export function AssessmentDashboard() {
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [loadingAssessments, setLoadingAssessments] = useState(true);
  const [assessmentsUnavailable, setAssessmentsUnavailable] = useState(false);

  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState<"all" | PracticeDifficulty>("all");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    let cancelled = false;
    codingRequest<AssessmentSummary[]>("coding-assessments?limit=50")
      .then((data) => {
        if (!cancelled) {
          setAssessments(data);
          setAssessmentsUnavailable(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAssessments([]);
          setAssessmentsUnavailable(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingAssessments(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    let easy = 0;
    let medium = 0;
    let hard = 0;
    for (const problem of CODING_PRACTICE_PROBLEMS) {
      if (problem.difficulty === "easy") easy += 1;
      else if (problem.difficulty === "medium") medium += 1;
      else hard += 1;
    }
    return { total: CODING_PRACTICE_PROBLEMS.length, easy, medium, hard };
  }, []);

  const filteredProblems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return CODING_PRACTICE_PROBLEMS.filter((problem) => {
      if (difficulty !== "all" && problem.difficulty !== difficulty) return false;
      if (category !== "All" && problem.category !== category) return false;
      if (!query) return true;
      return (
        problem.title.toLowerCase().includes(query) ||
        problem.summary.toLowerCase().includes(query) ||
        problem.category.toLowerCase().includes(query) ||
        problem.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    });
  }, [search, difficulty, category]);

  const hasFilters = search.trim() !== "" || difficulty !== "all" || category !== "All";
  const featured = CODING_PRACTICE_PROBLEMS[0];
  const randomHref =
    CODING_PRACTICE_PROBLEMS[Math.floor((counts.total - 1) / 2)]?.slug ?? "two-sum";
  const languageCount = Object.keys(CODING_LANGUAGE_LABELS).length;

  function resetFilters() {
    setSearch("");
    setDifficulty("all");
    setCategory("All");
  }

  return (
    <div className="coding-dashboard">
      <header className="coding-hero panel">
        <div className="coding-hero-copy">
          <p className="eyebrow">Student Coding Lab</p>
          <h1>Coding Compiler &amp; Practice</h1>
          <p className="lead">
            Practice placement-ready DSA problems in {languageCount} languages with a live Monaco
            editor, custom test cases, and instant execution.
          </p>
          <div className="coding-hero-stats">
            <span>
              <Code2 size={16} aria-hidden="true" />
              <b>{counts.total}</b> Problems
            </span>
            <span>
              <span className="coding-stat-dot is-easy" />
              <b>{counts.easy}</b> Easy · <b>{counts.medium}</b> Med · <b>{counts.hard}</b> Hard
            </span>
            <span>
              <FlaskConical size={16} aria-hidden="true" />
              <b>{languageCount}</b> Languages
            </span>
            <span>
              <Trophy size={16} aria-hidden="true" />
              <b>{assessments.length}</b> Live Tests
            </span>
          </div>
        </div>

        <div className="coding-hero-actions">
          {featured && (
            <Link className="btn primary" href={`/coding-practice/${featured.slug}`}>
              Start solving <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
          <Link className="btn" href={`/coding-practice/${randomHref}`}>
            <Shuffle size={15} aria-hidden="true" /> Try a medium problem
          </Link>
        </div>
      </header>

      {featured && (
        <section className="panel coding-practice-feature">
          <div className="coding-feature-copy">
            <div className="coding-feature-badges">
              <span className="coding-status-pill is-published">
                <Sparkles size={12} aria-hidden="true" /> Recommended starter
              </span>
              <span className={`coding-difficulty difficulty-${featured.difficulty}`}>
                {featured.difficulty}
              </span>
            </div>
            <h2>
              #{featured.number} · {featured.title}
            </h2>
            <p className="muted">{featured.summary}</p>
            <div className="coding-language-tags">
              {featured.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
              <span>{featured.testCases.length} sample tests</span>
              <span>{featured.marks} marks</span>
            </div>
          </div>
          <Link className="btn primary" href={`/coding-practice/${featured.slug}`}>
            Open compiler <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      )}

      <section className="coding-problems-section" aria-labelledby="practice-problems-heading">
        <div className="coding-assessment-heading">
          <div>
            <h2 id="practice-problems-heading">Practice Problems</h2>
            <p className="muted">
              Pick any question below to launch the browser compiler with starter code and test
              cases.
            </p>
          </div>
          <span className="coding-count-pill">
            Showing {filteredProblems.length} of {counts.total}
          </span>
        </div>

        <div className="panel coding-filter-bar">
          <div className="coding-filter-top">
            <label className="coding-search-field">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                className="coding-search-input"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search problems by name, topic, or tag…"
                aria-label="Search coding problems"
              />
              {search && (
                <button
                  type="button"
                  className="coding-search-clear"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </label>

            <div className="coding-difficulty-filters" role="group" aria-label="Filter by difficulty">
              {DIFFICULTIES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`coding-filter-pill${difficulty === item.value ? " active" : ""}`}
                  aria-pressed={difficulty === item.value}
                  onClick={() => setDifficulty(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="coding-topic-chips" role="group" aria-label="Filter by topic">
            {CODING_PRACTICE_CATEGORIES.map((topic) => (
              <button
                key={topic}
                type="button"
                className={`coding-topic-chip${category === topic ? " active" : ""}`}
                aria-pressed={category === topic}
                onClick={() => setCategory(topic)}
              >
                {topic}
              </button>
            ))}
            {hasFilters && (
              <button type="button" className="coding-reset-filters" onClick={resetFilters}>
                Reset filters
              </button>
            )}
          </div>
        </div>

        {filteredProblems.length > 0 ? (
          <div className="coding-problem-grid">
            {filteredProblems.map((problem) => (
              <article className="panel coding-problem-card" key={problem.slug}>
                <div className="coding-card-topline">
                  <span className="coding-problem-index">#{problem.number}</span>
                  <span className={`coding-difficulty difficulty-${problem.difficulty}`}>
                    {problem.difficulty}
                  </span>
                </div>

                <h3>
                  <Link href={`/coding-practice/${problem.slug}`}>{problem.title}</Link>
                </h3>
                <p className="coding-assessment-description">{problem.summary}</p>

                <div className="coding-language-tags">
                  {problem.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>

                <div className="coding-assessment-facts">
                  <span>
                    <Trophy size={14} aria-hidden="true" /> {problem.marks} marks
                  </span>
                  <span>
                    <Clock3 size={14} aria-hidden="true" /> ~{problem.estimatedMinutes} min
                  </span>
                  <span>
                    <FlaskConical size={14} aria-hidden="true" /> {problem.testCases.length} tests
                  </span>
                </div>

                <div className="coding-card-actions">
                  <Link className="btn outline-green" href={`/coding-practice/${problem.slug}`}>
                    Solve problem <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="panel pad coding-empty-state" role="status">
            <Search size={24} aria-hidden="true" />
            <h3>No matching problems</h3>
            <p className="muted">Try clearing your search or choosing a different topic or level.</p>
            <button type="button" className="btn primary" onClick={resetFilters}>
              Show all {counts.total} problems
            </button>
          </div>
        )}
      </section>

      <section className="coding-assessments-section" aria-labelledby="live-assessments-heading">
        <div className="coding-assessment-heading">
          <div>
            <h2 id="live-assessments-heading">Timed Coding Assessments</h2>
            <p className="muted">
              Live proctored coding exams with automated test-case grading.
            </p>
          </div>
          <span className="coding-count-pill">
            {assessments.length} {assessments.length === 1 ? "assessment" : "assessments"}
          </span>
        </div>

        {loadingAssessments ? (
          <div className="coding-assessment-grid" aria-busy="true" role="status">
            {[0, 1, 2].map((item) => (
              <div className="panel coding-assessment-card" key={item}>
                <div className="skeleton-block coding-card-skeleton-title" />
                <div className="skeleton-block coding-card-skeleton-line" />
                <div className="skeleton-block coding-card-skeleton-line short" />
              </div>
            ))}
          </div>
        ) : assessments.length > 0 ? (
          <div className="coding-assessment-grid">
            {assessments.map((item) => (
              <article className="panel coding-assessment-card" key={item.id}>
                <div className="coding-card-topline">
                  <span className="coding-status-pill is-published">Live exam</span>
                  <span className="muted text-sm">{item.questionCount} questions</span>
                </div>
                <h3>{item.title}</h3>
                <p className="muted coding-assessment-description">
                  {item.description || "Timed coding assessment with automated grading."}
                </p>
                <div className="coding-assessment-facts">
                  <span>
                    <Clock3 size={15} aria-hidden="true" /> {Math.round(item.durationSeconds / 60)}{" "}
                    min
                  </span>
                  <span>
                    <ClipboardCheck size={15} aria-hidden="true" /> {item.maxScore} marks
                  </span>
                </div>
                <div className="coding-language-tags">
                  {item.supportedLanguages.slice(0, 4).map((language) => (
                    <span key={language}>{CODING_LANGUAGE_LABELS[language]}</span>
                  ))}
                  {item.supportedLanguages.length > 4 && (
                    <span>+{item.supportedLanguages.length - 4}</span>
                  )}
                </div>
                <div className="coding-card-actions">
                  <Link className="btn primary" href={`/coding-assessment/${item.id}`}>
                    View assessment <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="panel pad coding-empty-state" role="status">
            <ClipboardCheck size={24} aria-hidden="true" />
            <h3>
              {assessmentsUnavailable
                ? "Timed assessments are currently offline"
                : "No live timed assessments right now"}
            </h3>
            <p className="muted">
              Sharpen your skills with the {counts.total} practice problems above in the built-in
              compiler while new exams are scheduled.
            </p>
          </div>
        )}
      </section>

      <section className="coding-trust-note panel pad">
        <ShieldCheck size={20} aria-hidden="true" />
        <p>
          Code executes safely via Judge0 across Python, C, C++, Java, JavaScript, TypeScript, C#,
          Go, Rust, PHP, and Ruby. Your camera feed during timed exams stays strictly in your
          browser — only event metadata is logged.
        </p>
      </section>
    </div>
  );
}
