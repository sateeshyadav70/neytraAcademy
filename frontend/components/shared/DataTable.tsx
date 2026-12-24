import type { QuestionTableData } from "@/modules/question/types";

export function DataTable({ table }: { table: QuestionTableData }) {
  return (
    <div className="my-3 overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full min-w-[360px] border-collapse text-left text-sm">
        {table.caption && (
          <caption className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
            {table.caption}
          </caption>
        )}
        <thead className="bg-slate-50 text-slate-700">
          <tr>
            {table.headers.map((header) => (
              <th
                key={header}
                className="border-b border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {table.rows.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-teal-50/40">
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-3 py-2 font-mono text-xs text-slate-800">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
