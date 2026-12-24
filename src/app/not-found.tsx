import Link from "next/link";
export default function Missing() {
  return (
    <section className="panel pad mt-8">
      <h1>404 · Page not found</h1>
      <p className="lead">This page may have moved or is no longer available.</p>
      <Link className="btn primary" href="/">
        Return home
      </Link>
    </section>
  );
}
