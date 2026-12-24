import type { TestDTO } from "@/modules/test/types";
import { Clock3, ListChecks, Trophy } from "lucide-react";
import { formatMinutesLabel } from "@/lib/utilities/time";
export function TestFacts({ test: t }: { test: TestDTO }) {
  return (
    <div className="facts">
      <span>
        <ListChecks />
        {t.questionCount} questions
      </span>
      <span>
        <Clock3 />
        {formatMinutesLabel(t.durationSeconds)}
      </span>
      <span>
        <Trophy />
        {t.totalMarks} marks
      </span>
    </div>
  );
}
