import { cn } from "../../lib/cn";
import type { ExamQuestionDto } from "../../types/exams";

type Props = {
  question: ExamQuestionDto;
  index: number;
  total: number;
  selectedAnswerId: string | null;
  /** Highlights the card as unanswered (after a review request). */
  missing: boolean;
  onSelect: (answerId: string) => void;
};

export default function QuestionCard({
  question,
  index,
  total,
  selectedAnswerId,
  missing,
  onSelect,
}: Props) {
  return (
    <li
      id={`question-${question.questionId}`}
      className={cn("card-feature p-5 shadow-none sm:p-6", missing && "border-danger")}
    >
      <fieldset aria-describedby={missing ? `missing-${question.questionId}` : undefined}>
        <legend className="w-full">
          <span className="eyebrow block">
            Question {index + 1} of {total}
          </span>
          <span className="mt-1.5 block text-base font-bold leading-snug text-ink sm:text-lg">
            {question.text}
          </span>
        </legend>

        <div className="mt-4 space-y-2.5">
          {question.answers.map((answer) => (
            <label
              key={answer.answerId}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm transition-colors hover:bg-page has-checked:border-accent has-checked:bg-accent-soft has-checked:font-semibold has-checked:text-accent-dark has-focus-visible:ring-2 has-focus-visible:ring-accent"
            >
              <input
                type="radio"
                name={question.questionId}
                value={answer.answerId}
                checked={selectedAnswerId === answer.answerId}
                onChange={() => onSelect(answer.answerId)}
                className="h-4 w-4 shrink-0 accent-accent"
              />
              <span>{answer.text}</span>
            </label>
          ))}
        </div>

        {missing && (
          <p id={`missing-${question.questionId}`} className="field-error mt-3 font-semibold">
            Choose an answer.
          </p>
        )}
      </fieldset>
    </li>
  );
}