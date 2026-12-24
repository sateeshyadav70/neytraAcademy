import type { ActiveAttemptDTO } from "@/modules/attempt/types";

type Props = {
  questions: ActiveAttemptDTO["questions"];
  answers: Record<string, string | null>;
  current: number;
  visited: number[];
  marked: number[];
  disabled: boolean;
  go: (index: number) => void;
};

export function QuestionPalette({
  questions,
  answers,
  current,
  visited,
  marked,
  disabled,
  go,
}: Props) {
  const answered = Object.values(answers).filter(Boolean).length;
  const unanswered = questions.length - answered;
  return (
    <>
      {" "}
      <h2>Question palette</h2>
      <div className="palette">
        {questions.map((item, i) => {
          const state = marked.includes(i)
            ? "marked"
            : answers[item.questionId]
              ? "answered"
              : visited.includes(i)
                ? "unanswered"
                : "unvisited";
          return (
            <button
              key={item.questionId}
              disabled={disabled}
              aria-label={"Question " + (i + 1) + ", " + state}
              aria-current={current === i ? "step" : undefined}
              className={state}
              onClick={() => go(i)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <ul className="legend">
        <li>
          <i className="answered" />
          Answered ({answered})
        </li>
        <li>
          <i className="unanswered" />
          Unanswered ({unanswered})
        </li>
        <li>
          <i className="marked" />
          Marked for review ({marked.length})
        </li>
        <li>
          <i className="unvisited" />
          Not visited ({questions.length - visited.length})
        </li>
      </ul>
    </>
  );
}
