"use client";
import { useState } from "react";
import type { QuestionTableData } from "@/modules/question/types";

export default function TableChart({
  table,
  columns,
}: {
  table: QuestionTableData;
  columns: number[];
}) {
  const [column, setColumn] = useState(columns[0]!);
  const max = table.rows.reduce((m, row) => Math.max(m, Number(row[column])), 1);
  return (
    <figure className="my-3 rounded-lg bg-slate-50 p-4">
      <figcaption className="mb-3 font-semibold">{table.caption ?? "Compare values"}</figcaption>
      <label className="block mb-3">
        Compare by
        <select
          className="field bg-white"
          value={column}
          onChange={(event) => setColumn(Number(event.target.value))}
        >
          {columns.map((index) => (
            <option key={index} value={index}>
              {table.headers[index]}
            </option>
          ))}
        </select>
      </label>
      {table.rows.map((row, index) => (
        <div
          key={index}
          className="grid items-center gap-3 grid-cols-[minmax(4rem,25%)_1fr_auto] text-sm py-1"
        >
          <span>{row[0]}</span>
          <div className="bg-slate-200 h-3 rounded-sm" aria-hidden="true">
            <div
              className="h-full bg-green-700 rounded-sm"
              style={{ width: (100 * Number(row[column])) / max + "%" }}
            />
          </div>
          <b>{row[column]}</b>
        </div>
      ))}
    </figure>
  );
}
