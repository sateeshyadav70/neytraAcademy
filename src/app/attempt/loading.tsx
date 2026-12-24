export default function Loading() {
  return (
    <div className="space-y-5 py-6 motion-safe:animate-pulse" role="status">
      <span className="sr-only">Loading content</span>
      {[1, 2, 3].map((n) => (
        <div className="rounded-xl bg-slate-100 h-32" key={n} />
      ))}
    </div>
  );
}
