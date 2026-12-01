import { AlertCircle } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import CourseNotFound from "../../components/course/CourseNotFound";
import EmptyState from "../../components/ui/EmptyState";
import { cn } from "../../lib/cn";
import { useExamOverview } from "../../queries/exam.query";
import type { ExamAttemptResultDto } from "../../types/exams";

type LocationState = {
  cancelled?: boolean;
  result?: ExamAttemptResultDto;
} | null;

export default function ExamResult() {
  const { courseId } = useParams<{ courseId: string }>();
  const location = useLocation();
  const state = location.state as LocationState;

  const {
    data: overview,
    isLoading,
    isError,
    error,
    refetch,
  } = useExamOverview(courseId);

  if (isLoading && !state?.result) {
    return (
      <div
        className="mx-auto max-w-md animate-pulse space-y-4 py-20 text-center"
        aria-busy="true"
      >
        <div className="mx-auto h-4 w-20 rounded bg-surface-muted" />
        <div className="mx-auto h-16 w-36 rounded bg-surface-muted" />
        <div className="mx-auto h-4 w-48 rounded bg-surface-muted" />
      </div>
    );
  }

  if (isError && !state?.result) {
    return (
      <div className="card">
        <EmptyState
          icon={AlertCircle}
          title="Could not load exam result"
          description={getApiErrorMessage(error)}
          action={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => refetch()}
            >
              Try again
            </button>
          }
        />
      </div>
    );
  }

  const latestAttempt = overview?.attempts[0];
  const attempt = state?.result ?? latestAttempt;

  if (!attempt) {
    return <CourseNotFound />;
  }

  const isCancelled =
    Boolean(state?.cancelled) || attempt.status === "Cancelled";
  const passMarkPercent = attempt.passMarkPercent;
  const score = isCancelled ? 0 : Math.round(attempt.scorePercent ?? 0);
  const passed = !isCancelled && Boolean(attempt.passed);
  const canRetry =
    !passed &&
    (overview
      ? overview.canStartNewAttempt || (overview.remainingAttempts ?? 1) > 0
      : false);
  const certCode = attempt.certificateCode ?? overview?.certificateCode;

  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p
        className={cn("eyebrow", passed ? "text-success" : "text-danger-dark")}
      >
        {isCancelled ? "Cancelled" : passed ? "Passed" : "Not passed"}
      </p>
      <h1 className="mt-2 text-7xl font-extrabold tracking-tight text-ink">
        {score}%
      </h1>
      <p className="mt-3 text-muted">
        {isCancelled
          ? "Attempt was cancelled due to leaving the exam page."
          : passed
            ? `Pass mark is ${passMarkPercent}%. Well done.`
            : `Pass mark is ${passMarkPercent}%.`}
      </p>

      {"correctAnswers" in attempt && !isCancelled && (
        <p className="mt-1 text-xs font-medium text-muted">
          {attempt.correctAnswers} of {attempt.totalQuestions} questions correct
        </p>
      )}

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        {passed || overview?.hasPassed ? (
          <Link
            to={certCode ? `/verify/${certCode}` : "/certificates"}
            className="btn btn-primary"
          >
            View certificate
          </Link>
        ) : canRetry ? (
          <Link to={`/exam/${courseId}`} className="btn btn-primary">
            Try again
          </Link>
        ) : overview?.remainingAttempts === 0 ? (
          <p className="text-sm font-semibold text-muted">No attempts left</p>
        ) : null}

        <Link to="/my-learning" className="btn btn-secondary">
          Back to my learning
        </Link>
      </div>
    </div>
  );
}
