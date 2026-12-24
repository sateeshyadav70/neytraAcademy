import { CodeBlock } from "@/components/shared/CodeBlock";
import { ChartToggle } from "./ChartToggle";
import { DataTable } from "@/components/shared/DataTable";
import type { PublicQuestionDTO, QuestionOption } from "@/modules/question/types";
import { CheckCircle2, XCircle } from "lucide-react";
export function Prompt({
  question: q,
}: {
  question: Pick<PublicQuestionDTO, "questionText" | "codeSnippet" | "tableData">;
}) {
  return (
    <>
      <p className="prompt">{q.questionText}</p>
      {q.codeSnippet && <CodeBlock snippet={q.codeSnippet} />}
      {q.tableData && (
        <>
          <DataTable table={q.tableData} />
          <ChartToggle table={q.tableData} />
        </>
      )}
    </>
  );
}
export function Choices({
  name,
  options,
  selected,
  correct,
  onSelect,
  disabled,
}: {
  name: string;
  options: QuestionOption[];
  selected?: string;
  correct?: string;
  onSelect: (id: string) => void;
  disabled: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0 grid gap-2 my-4">
      <legend className="sr-only">Choose one answer</legend>
      {options.map((o) => {
        const state = correct
          ? o.id === correct
            ? "right"
            : selected === o.id
              ? "wrong"
              : ""
          : selected === o.id
            ? "chosen"
            : "";
        return (
          <label key={o.id} className={"choice " + state}>
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={selected === o.id}
              value={o.id}
              onChange={() => onSelect(o.id)}
            />
            <b>{o.id.toUpperCase()}</b>
            <span>{o.text}</span>
            {state === "right" ? (
              <CheckCircle2 aria-label="Correct" />
            ) : state === "wrong" ? (
              <XCircle aria-label="Incorrect" />
            ) : null}
          </label>
        );
      })}
    </fieldset>
  );
}
