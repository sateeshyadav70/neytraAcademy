"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="panel pad mt-8">
      <h1>Couldn’t load this page</h1>
      <p className="lead">The service may be temporarily unavailable.</p>
      <button className="btn primary" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
