import { CheckCircle2, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { pluralize } from "../../lib/format";

type Props = {
  remaining: number;
  examPath: string;
  hasPassed?: boolean;
};

export default function ExamUnlock({remaining, examPath, hasPassed = false}: Props) {
  if (hasPassed) {
    return (
      <div className="mt-6 flex items-center gap-2.5 rounded-xl bg-success-soft p-5 text-sm font-semibold text-success">
        <CheckCircle2 size={18} aria-hidden="true" />
        <span>You have completed all lessons and passed the final exam.</span>
      </div>
    );
  }

  if (remaining === 0) {
    return (
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-accent-soft p-5">
        <p className="font-semibold text-accent-dark">
          All lessons completed. The exam is unlocked.
        </p>
        <Link to={examPath} className="btn btn-primary">
          Start the exam
        </Link>
      </div>
    );
  }

  return (
    <p className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-muted sm:justify-start">
      <Lock size={16} aria-hidden="true" />
      Complete {remaining} more {pluralize(remaining, "lesson")} to unlock the
      final exam.
    </p>
  );
}
