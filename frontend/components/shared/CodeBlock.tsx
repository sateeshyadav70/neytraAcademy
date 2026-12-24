import type { QuestionCodeSnippet } from "@/modules/question/types";

export function CodeBlock({ snippet }: { snippet: QuestionCodeSnippet }) {
  return (
    <div className="my-3 overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
        <span>{snippet.language}</span>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-sm leading-relaxed text-slate-100">
        <code>{snippet.code}</code>
      </pre>
    </div>
  );
}
