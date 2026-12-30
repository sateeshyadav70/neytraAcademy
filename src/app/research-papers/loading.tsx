export default function ResearchPapersLoading() {
  return (
    <div className="papers-page" aria-busy="true" aria-label="Loading research papers">
      <div className="skeleton-block" style={{ height: 156, width: "100%", borderRadius: 14 }} />
      <div className="skeleton-block" style={{ height: 84, width: "100%", borderRadius: 12 }} />
      <div className="papers-grid">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div
            className="skeleton-block"
            key={item}
            style={{ height: 245, width: "100%", borderRadius: 14 }}
          />
        ))}
      </div>
    </div>
  );
}
