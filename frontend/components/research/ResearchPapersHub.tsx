"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  BookOpenText,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileUp,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  buildBibtex,
  CURATED_RESEARCH_PAPERS,
  formatBytes,
  RESEARCH_PAPER_CATEGORIES,
  type ResearchPaperCategory,
  type ResearchPaperItem,
} from "@/lib/research-papers";

type SortMode = "newest" | "oldest" | "title";

const MAX_UPLOAD_MB = 10;

export function ResearchPapersHub() {
  const [uploadedPapers, setUploadedPapers] = useState<ResearchPaperItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"All" | ResearchPaperCategory>("All");
  const [sort, setSort] = useState<SortMode>("newest");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Add paper modal state
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [formCategory, setFormCategory] = useState<ResearchPaperCategory>("Agentic AI");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [venue, setVenue] = useState("arXiv preprint");
  const [arxivId, setArxivId] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [summary, setSummary] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reader modal state
  const [selectedPaper, setSelectedPaper] = useState<ResearchPaperItem | null>(null);
  const [copiedBibtex, setCopiedBibtex] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/research-papers", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = (await res.json()) as { data?: ResearchPaperItem[] };
        return Array.isArray(json.data) ? json.data : null;
      })
      .then((data) => {
        if (!cancelled && data) setUploadedPapers(data);
      })
      .catch(() => {
        // Keep curated catalog visible even if database is unreachable.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!addOpen && !selectedPaper) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAddOpen(false);
        setSelectedPaper(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [addOpen, selectedPaper]);

  const allPapers = useMemo(() => {
    const merged = [...uploadedPapers, ...CURATED_RESEARCH_PAPERS];
    return merged;
  }, [uploadedPapers]);

  const stats = useMemo(() => {
    const genAi = allPapers.filter((p) => p.category === "Generative AI").length;
    const agenticAi = allPapers.filter((p) => p.category === "Agentic AI").length;
    const customCount = uploadedPapers.length;
    return { total: allPapers.length, genAi, agenticAi, customCount };
  }, [allPapers, uploadedPapers.length]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allPapers.filter((paper) => {
      if (category !== "All" && paper.category !== category) return false;
      if (!q) return true;
      return (
        paper.title.toLowerCase().includes(q) ||
        paper.authors.toLowerCase().includes(q) ||
        paper.summary.toLowerCase().includes(q) ||
        paper.venue.toLowerCase().includes(q) ||
        (paper.arxivId ?? "").toLowerCase().includes(q) ||
        paper.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "oldest") return a.year - b.year || a.title.localeCompare(b.title);
      if (a.origin !== b.origin) return a.origin === "uploaded" ? -1 : 1;
      return b.year - a.year || b.createdAt.localeCompare(a.createdAt);
    });
  }, [allPapers, category, search, sort]);

  function resetForm() {
    setTitle("");
    setAuthors("");
    setFormCategory("Agentic AI");
    setYear(String(new Date().getFullYear()));
    setVenue("arXiv preprint");
    setArxivId("");
    setPdfUrl("");
    setSourceUrl("");
    setTagsInput("");
    setSummary("");
    setPdfFile(null);
    setFormError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleFileChange(file: File | null) {
    setFormError("");
    if (!file) {
      setPdfFile(null);
      return;
    }
    if (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setFormError("Please select a valid .pdf file.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setFormError(`PDF file must be ${MAX_UPLOAD_MB} MB or smaller.`);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setPdfFile(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFormError("");
    setNotice("");
    setError("");

    const trimmedArxiv = arxivId.trim().replace(/^arxiv:/i, "");
    const resolvedPdfUrl =
      pdfUrl.trim() || (!pdfFile && trimmedArxiv ? `https://arxiv.org/pdf/${trimmedArxiv}.pdf` : "");
    const resolvedSourceUrl =
      sourceUrl.trim() || (trimmedArxiv ? `https://arxiv.org/abs/${trimmedArxiv}` : "");

    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("authors", authors.trim());
      formData.append("category", formCategory);
      formData.append("year", year);
      formData.append("venue", venue.trim() || "arXiv preprint");
      formData.append("summary", summary.trim());
      formData.append("tags", tagsInput.trim());
      if (trimmedArxiv) formData.append("arxivId", trimmedArxiv);
      if (resolvedSourceUrl) formData.append("sourceUrl", resolvedSourceUrl);
      if (resolvedPdfUrl) formData.append("pdfUrl", resolvedPdfUrl);
      if (pdfFile) formData.append("pdfFile", pdfFile);

      const response = await fetch("/api/v1/research-papers", {
        method: "POST",
        body: formData,
      });
      const json = (await response.json()) as { data?: ResearchPaperItem; message?: string };
      if (!response.ok || !json.data) {
        throw new Error(json.message || "Could not save research paper.");
      }
      setUploadedPapers((current) => [json.data!, ...current]);
      setNotice(`Added “${json.data.title}” — users can now download it as PDF.`);
      resetForm();
      setAddOpen(false);
    } catch (reason) {
      setFormError(
        reason instanceof Error ? reason.message : "Could not save research paper right now.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(paper: ResearchPaperItem) {
    if (paper.origin !== "uploaded" || deletingId) return;
    if (!window.confirm(`Remove “${paper.title}” from Research Papers?`)) return;
    setDeletingId(paper.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/v1/research-papers/${paper.id}`, {
        method: "DELETE",
      });
      const json = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(json.message || "Could not remove research paper.");
      setUploadedPapers((current) => current.filter((item) => item.id !== paper.id));
      if (selectedPaper?.id === paper.id) setSelectedPaper(null);
      setNotice(`Removed “${paper.title}”.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove research paper.");
    } finally {
      setDeletingId(null);
    }
  }

  async function copyCitation(paper: ResearchPaperItem) {
    try {
      await navigator.clipboard.writeText(buildBibtex(paper));
      setCopiedBibtex(true);
      window.setTimeout(() => setCopiedBibtex(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  const hasFilters = search.trim() !== "" || category !== "All";

  return (
    <div className="papers-page">
      <header className="coding-hero panel">
        <div className="coding-hero-copy">
          <p className="eyebrow">Generative AI · Agentic AI · RAG Library</p>
          <h1>Research Papers</h1>
          <p className="lead">
            Explore foundational and latest papers in Generative AI, Agentic AI, RAG, and LLM
            reasoning. Add new papers anytime with PDF upload or arXiv links, and download any
            paper as a PDF.
          </p>
          <div className="coding-hero-stats">
            <span>
              <BookOpenText size={16} aria-hidden="true" />
              <b>{stats.total}</b> Papers
            </span>
            <span>
              <Sparkles size={15} aria-hidden="true" />
              <b>{stats.genAi}</b> Generative AI
            </span>
            <span>
              <span className="coding-stat-dot" />
              <b>{stats.agenticAi}</b> Agentic AI
            </span>
            <span>
              <Download size={15} aria-hidden="true" />
              <b>{stats.customCount}</b> Uploaded
            </span>
          </div>
        </div>

        <div className="coding-hero-actions">
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              resetForm();
              setAddOpen(true);
            }}
          >
            <Plus size={16} aria-hidden="true" />
            Add research paper
          </button>
        </div>
      </header>

      {notice && (
        <p className="coding-notice" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="coding-alert" role="alert">
          {error}
        </p>
      )}

      <div className="panel coding-filter-bar">
        <div className="coding-filter-top">
          <label className="coding-search-field">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="coding-search-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title, author, arXiv ID, or topic…"
              aria-label="Search research papers"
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

          <label className="papers-sort-control">
            <span className="muted text-sm">Sort</span>
            <select
              className="field"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortMode)}
              aria-label="Sort research papers"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="title">Title A–Z</option>
            </select>
          </label>
        </div>

        <div className="coding-topic-chips" role="group" aria-label="Filter by research area">
          {(["All", ...RESEARCH_PAPER_CATEGORIES] as const).map((item) => (
            <button
              key={item}
              type="button"
              className={`coding-topic-chip${category === item ? " active" : ""}`}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
          {hasFilters && (
            <button
              type="button"
              className="coding-reset-filters"
              onClick={() => {
                setSearch("");
                setCategory("All");
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      <div className="coding-assessment-heading">
        <div>
          <h2>Paper Library</h2>
          <p className="muted">
            {loading
              ? "Loading library…"
              : "Read abstracts, copy BibTeX citations, or download full PDFs directly."}
          </p>
        </div>
        <span className="coding-count-pill">
          Showing {filtered.length} of {allPapers.length}
        </span>
      </div>

      {filtered.length > 0 ? (
        <div className="papers-grid">
          {filtered.map((paper) => (
            <article className="panel paper-card" key={paper.id}>
              <div className="coding-card-topline">
                <span className="paper-category-pill">{paper.category}</span>
                <div className="paper-card-badges">
                  <span className="paper-year-badge">{paper.year}</span>
                  {paper.origin === "uploaded" && (
                    <span className="coding-status-pill is-published">
                      {paper.hasUploadedPdf ? "PDF uploaded" : "Added"}
                    </span>
                  )}
                </div>
              </div>

              <h3>
                <button
                  type="button"
                  className="paper-title-btn"
                  onClick={() => {
                    setCopiedBibtex(false);
                    setSelectedPaper(paper);
                  }}
                >
                  {paper.title}
                </button>
              </h3>

              <p className="paper-authors">{paper.authors}</p>
              <p className="paper-summary">{paper.summary}</p>

              <div className="coding-language-tags">
                {paper.arxivId && <span>arXiv:{paper.arxivId}</span>}
                {paper.tags.slice(0, 3).map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
                {paper.pdfSizeBytes && <span>{formatBytes(paper.pdfSizeBytes)}</span>}
              </div>

              <div className="paper-card-actions">
                {paper.origin === "uploaded" ? (
                  <a className="btn primary" href={paper.downloadUrl} download>
                    <Download size={15} aria-hidden="true" />
                    Download PDF
                  </a>
                ) : (
                  <a
                    className="btn primary"
                    href={paper.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                  >
                    <Download size={15} aria-hidden="true" />
                    Download PDF
                  </a>
                )}

                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setCopiedBibtex(false);
                    setSelectedPaper(paper);
                  }}
                >
                  Abstract
                </button>

                {paper.origin === "uploaded" && (
                  <button
                    type="button"
                    className="paper-delete-btn"
                    onClick={() => void handleDelete(paper)}
                    disabled={deletingId === paper.id}
                    aria-label={`Remove ${paper.title}`}
                    title="Remove paper"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel pad coding-empty-state" role="status">
          <Search size={24} aria-hidden="true" />
          <h3>No matching research papers</h3>
          <p className="muted">Try another keyword, reset filters, or add a new paper yourself.</p>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              setSearch("");
              setCategory("All");
            }}
          >
            Show all papers
          </button>
        </div>
      )}

      {addOpen && (
        <div
          className="paper-modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setAddOpen(false);
          }}
        >
          <div className="paper-modal panel" role="dialog" aria-modal="true" aria-labelledby="add-paper-title">
            <div className="paper-modal-head">
              <div>
                <p className="eyebrow">Contribute to library</p>
                <h2 id="add-paper-title">Add Research Paper</h2>
              </div>
              <button
                type="button"
                className="paper-modal-close"
                aria-label="Close modal"
                onClick={() => setAddOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form className="paper-form" onSubmit={handleSubmit}>
              <label className="coding-field-label paper-field-wide">
                Paper title *
                <input
                  className="field"
                  required
                  minLength={3}
                  maxLength={240}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g., Agentic RAG: Autonomous Retrieval Workflows"
                />
              </label>

              <label className="coding-field-label paper-field-wide">
                Authors *
                <input
                  className="field"
                  required
                  minLength={2}
                  maxLength={400}
                  value={authors}
                  onChange={(event) => setAuthors(event.target.value)}
                  placeholder="e.g., Jane Doe, John Smith"
                />
              </label>

              <label className="coding-field-label">
                Category *
                <select
                  className="field"
                  value={formCategory}
                  onChange={(event) => setFormCategory(event.target.value as ResearchPaperCategory)}
                >
                  {RESEARCH_PAPER_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="coding-field-label">
                Year *
                <input
                  className="field"
                  type="number"
                  required
                  min={1990}
                  max={2100}
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                />
              </label>

              <label className="coding-field-label">
                Venue / Journal
                <input
                  className="field"
                  maxLength={140}
                  value={venue}
                  onChange={(event) => setVenue(event.target.value)}
                  placeholder="NeurIPS 2025 / arXiv preprint"
                />
              </label>

              <label className="coding-field-label">
                arXiv ID (optional)
                <input
                  className="field"
                  maxLength={40}
                  value={arxivId}
                  onChange={(event) => setArxivId(event.target.value)}
                  placeholder="e.g., 2404.16130"
                />
              </label>

              <label className="coding-field-label paper-field-wide">
                Abstract / Summary *
                <textarea
                  className="field"
                  required
                  minLength={10}
                  maxLength={4000}
                  rows={4}
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                  placeholder="Summarize the key contribution, architecture, and results of the paper…"
                />
              </label>

              <label className="coding-field-label paper-field-wide">
                Tags (comma separated)
                <input
                  className="field"
                  value={tagsInput}
                  onChange={(event) => setTagsInput(event.target.value)}
                  placeholder="Agents, Tool Use, RAG, Reasoning"
                />
              </label>

              <div className="paper-upload-box paper-field-wide">
                <div className="paper-upload-head">
                  <FileUp size={18} aria-hidden="true" />
                  <div>
                    <strong>Upload PDF file (recommended, max {MAX_UPLOAD_MB} MB)</strong>
                    <p className="muted text-sm">
                      Or provide a direct PDF URL below. If neither is provided, a downloadable PDF
                      summary brief is generated automatically.
                    </p>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="paper-file-input"
                  onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
                />
                {pdfFile && (
                  <p className="paper-selected-file">
                    Selected: <strong>{pdfFile.name}</strong> ({formatBytes(pdfFile.size)})
                  </p>
                )}
              </div>

              <label className="coding-field-label">
                Direct PDF URL (optional)
                <input
                  className="field"
                  type="url"
                  value={pdfUrl}
                  onChange={(event) => setPdfUrl(event.target.value)}
                  placeholder="https://arxiv.org/pdf/..."
                />
              </label>

              <label className="coding-field-label">
                Paper page URL (optional)
                <input
                  className="field"
                  type="url"
                  value={sourceUrl}
                  onChange={(event) => setSourceUrl(event.target.value)}
                  placeholder="https://arxiv.org/abs/..."
                />
              </label>

              {formError && (
                <p className="coding-alert paper-field-wide" role="alert">
                  {formError}
                </p>
              )}

              <div className="paper-modal-actions paper-field-wide">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setAddOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn primary" disabled={submitting}>
                  {submitting ? "Saving…" : "Save research paper"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedPaper && (
        <div
          className="paper-modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedPaper(null);
          }}
        >
          <div
            className="paper-modal panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="paper-detail-title"
          >
            <div className="paper-modal-head">
              <div>
                <div className="paper-card-badges">
                  <span className="paper-category-pill">{selectedPaper.category}</span>
                  <span className="paper-year-badge">{selectedPaper.year}</span>
                  <span className="muted text-sm">{selectedPaper.venue}</span>
                </div>
                <h2 id="paper-detail-title">{selectedPaper.title}</h2>
              </div>
              <button
                type="button"
                className="paper-modal-close"
                aria-label="Close modal"
                onClick={() => setSelectedPaper(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="paper-detail-body">
              <p className="paper-authors">{selectedPaper.authors}</p>

              <div>
                <h3 className="paper-section-label">Abstract</h3>
                <p className="paper-full-summary">{selectedPaper.summary}</p>
              </div>

              {selectedPaper.tags.length > 0 && (
                <div className="coding-language-tags">
                  {selectedPaper.arxivId && <span>arXiv:{selectedPaper.arxivId}</span>}
                  {selectedPaper.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              )}

              <div>
                <div className="compiler-example-head">
                  <h3 className="paper-section-label">BibTeX Citation</h3>
                  <button
                    type="button"
                    className="compiler-inline-btn"
                    onClick={() => void copyCitation(selectedPaper)}
                  >
                    {copiedBibtex ? (
                      <>
                        <Check size={13} aria-hidden="true" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy size={13} aria-hidden="true" /> Copy BibTeX
                      </>
                    )}
                  </button>
                </div>
                <pre className="compiler-code-box">{buildBibtex(selectedPaper)}</pre>
              </div>

              <div className="paper-modal-actions">
                {selectedPaper.sourceUrl && (
                  <a
                    className="btn"
                    href={selectedPaper.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink size={15} aria-hidden="true" />
                    Source page
                  </a>
                )}
                <a
                  className="btn primary"
                  href={selectedPaper.downloadUrl}
                  target={selectedPaper.origin === "curated" ? "_blank" : undefined}
                  rel={selectedPaper.origin === "curated" ? "noopener noreferrer" : undefined}
                  download
                >
                  <Download size={15} aria-hidden="true" />
                  Download PDF
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
