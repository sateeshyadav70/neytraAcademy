export default function CodingPracticeLoading() {
  return (
    <div className="compiler-page" aria-busy="true" aria-label="Loading coding compiler">
      <div className="skeleton-block" style={{ height: 34, width: 220 }} />
      <div className="skeleton-block" style={{ height: 76, width: "100%" }} />
      <div className="compiler-split">
        <div className="skeleton-block" style={{ height: 520, width: "100%" }} />
        <div className="skeleton-block" style={{ height: 520, width: "100%" }} />
      </div>
    </div>
  );
}
