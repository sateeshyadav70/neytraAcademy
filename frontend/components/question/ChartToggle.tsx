"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { ChartColumn } from "lucide-react";
import type { QuestionTableData } from "@/modules/question/types";
import { useIntersectionReveal } from "@/hooks/useIntersectionReveal";
const Chart = dynamic(() => import("./TableChart"), {
  loading: () => <p role="status">Loading chart…</p>,
});
export function ChartToggle({ table }: { table: QuestionTableData }) {
  const [open, setOpen] = useState(false);
  const { ref, isVisible } = useIntersectionReveal();
  const columns = table.headers.flatMap((_, i) =>
    i > 0 && table.rows.every((row) => /^\d+(\.\d+)?$/.test(row[i] ?? "")) ? [i] : [],
  );
  if (!columns.length || !table.rows.length) return null;
  return (
    <div className="no-print no-script-hide" ref={ref}>
      <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        <ChartColumn />
        {open ? "Hide chart" : "Show chart"}
      </button>
      {isVisible && open && <Chart table={table} columns={columns} />}
    </div>
  );
}
