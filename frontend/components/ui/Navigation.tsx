import Link from "next/link";
import { ChevronRight, ArrowLeft, ArrowRight } from "lucide-react";
import type { PaginationMeta } from "@/types/api";
import { paged } from "@/lib/utilities/routes";

export function Breadcrumbs({
  trail = [],
  current,
}: {
  trail?: [string, string][];
  current: string;
}) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {([["Home", "/"], ...trail] as [string, string][]).map(([label, href]) => (
        <span key={href}>
          <Link href={href}>{label}</Link>
          <ChevronRight size={14} />
        </span>
      ))}
      <span aria-current="page">{current}</span>
    </nav>
  );
}
export function Pagination({
  meta: { page, totalPages },
  base,
}: {
  meta: PaginationMeta;
  base: string;
}) {
  if (totalPages < 2) return null;
  return (
    <nav aria-label="Pagination" className="pager no-print">
      {page > 1 && (
        <Link className="btn" href={paged(base, page - 1)}>
          <ArrowLeft /> Previous
        </Link>
      )}
      <span>
        Page {page} of {totalPages}
      </span>
      {page < totalPages && (
        <Link className="btn" href={paged(base, page + 1)}>
          Next <ArrowRight />
        </Link>
      )}
    </nav>
  );
}
export function Links({ title, items }: { title: string; items: [string, string][] }) {
  if (!items.length) return null;
  return (
    <section className="panel">
      <h2 className="panel-title">{title}</h2>
      {items.map(([name, url]) => (
        <Link prefetch={false} className="row-link" key={url} href={url}>
          {name}
          <ChevronRight size={16} />
        </Link>
      ))}
    </section>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="panel pad muted" role="status">
      {children}
    </div>
  );
}
