export default function CodingAssessmentLoading() {
  return (
    <div className="coding-dashboard" aria-busy="true" aria-label="Loading coding assessments">
      <div className="skeleton-block" style={{ height: 156, width: "100%", borderRadius: 14 }} />
      <div className="skeleton-block" style={{ height: 108, width: "100%", borderRadius: 14 }} />
      <div className="coding-problem-grid">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div
            className="skeleton-block"
            key={item}
            style={{ height: 224, width: "100%", borderRadius: 14 }}
          />
        ))}
      </div>
    </div>
  );
}
