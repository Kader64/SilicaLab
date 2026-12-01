import { isAxiosError } from "axios";
import { AlertCircle, Lock } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import CourseNotFound from "../../components/course/CourseNotFound";
import ExamCancelled from "../../components/exam/ExamCancelled";
import ExamHeader from "../../components/exam/ExamHeader";
import ExamIntro from "../../components/exam/ExamIntro";
import ExamLeaveDialog from "../../components/exam/ExamLeaveDialog";
import FocusWarningDialog from "../../components/exam/FocusWarningDialog";
import QuestionCard from "../../components/exam/QuestionCard";
import SubmitDialog from "../../components/exam/SubmitDialog";
import EmptyState from "../../components/ui/EmptyState";
import { useCountdown } from "../../hooks/useCountdown";
import { useExamGuard } from "../../hooks/useExamGuard";
import {
  useAbandonAttempt,
  useExamOverview,
  useRecordFocusLoss,
  useSaveAttemptAnswer,
  useStartOrResumeAttempt,
  useSubmitAttempt,
} from "../../queries/exam.query";
import type { ActiveExamAttemptDto } from "../../types/exams";

type Phase = "intro" | "running" | "cancelled";

export default function Exam() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const {
    data: overview,
    isLoading,
    isError,
    error,
    refetch,
  } = useExamOverview(courseId);

  const startMutation = useStartOrResumeAttempt(courseId ?? "");

  const [phase, setPhase] = useState<Phase>("intro");
  const [attempt, setAttempt] = useState<ActiveExamAttemptDto | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showUnanswered, setShowUnanswered] = useState(false);
  const submittedRef = useRef(false);

  const attemptId = attempt?.attemptId ?? "";
  const saveAnswerMutation = useSaveAttemptAnswer(attemptId);
  const focusLossMutation = useRecordFocusLoss(attemptId, courseId ?? "");
  const abandonMutation = useAbandonAttempt(attemptId, courseId ?? "");
  const submitMutation = useSubmitAttempt(attemptId, courseId ?? "");

  const running = phase === "running" && Boolean(attempt);
  const maxFocusLosses = attempt?.maxFocusLosses ?? overview?.maxFocusLosses ?? 3;
  const resultPath = `/exam/${courseId}/result`;

  const handleCancelledByFocusLoss = useCallback(() => {
    setConfirmOpen(false);
    setPhase("cancelled");
  }, []);

  const guard = useExamGuard({
    active: running,
    initialWarnings: attempt?.focusLossCount ?? 0,
    limit: maxFocusLosses,
    onFocusLoss: async () => {
      if (!attemptId) return;
      return await focusLossMutation.mutateAsync();
    },
    onLimitReached: handleCancelledByFocusLoss,
    onAbandon: async () => {
      if (!attemptId) return;
      await abandonMutation.mutateAsync();
    },
  });

  const handleSubmit = useCallback(async () => {
    if (submittedRef.current || !attempt) return;
    submittedRef.current = true;
    setConfirmOpen(false);

    try {
      const result = await submitMutation.mutateAsync();
      guard.allowLeaving();
      navigate(resultPath, { state: { result } });
    } catch {
      submittedRef.current = false;
    }
  }, [attempt, guard, navigate, resultPath, submitMutation]);

  const expiresAtMs = attempt?.expiresAt ? new Date(attempt.expiresAt).getTime() : 0;
  const hasTimeLimit = Boolean(attempt?.expiresAt);
  const remainingMs = useCountdown(expiresAtMs, running && hasTimeLimit, handleSubmit);

  async function handleStart() {
    try {
      const activeAttempt = await startMutation.mutateAsync();
      const restoredAnswers: Record<string, string> = {};
      for (const q of activeAttempt.questions) {
        if (q.selectedAnswerId) {
          restoredAnswers[q.questionId] = q.selectedAnswerId;
        }
      }
      submittedRef.current = false;
      setAnswers(restoredAnswers);
      setAttempt(activeAttempt);
      setPhase("running");
    } catch {
      // Handled by startMutation.error
    }
  }

  function handleSelectAnswer(questionId: string, answerId: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: answerId }));
    saveAnswerMutation.mutate({ questionId, selectedAnswerId: answerId });
  }

  function reviewUnanswered() {
    if (!attempt) return;
    setConfirmOpen(false);
    setShowUnanswered(true);
    const first = attempt.questions.find((q) => !answers[q.questionId]);
    if (first) {
      document
        .getElementById(`question-${first.questionId}`)
        ?.scrollIntoView({ block: "center" });
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl animate-pulse space-y-6 pb-12" aria-busy="true">
        <div className="h-48 rounded-2xl bg-surface-muted" />
        <div className="h-24 rounded-2xl bg-surface-muted" />
        <div className="h-20 rounded-2xl bg-surface-muted" />
      </div>
    );
  }

  if (isError) {
    const status = isAxiosError(error) ? error.response?.status : undefined;

    if (status === 404) {
      return <CourseNotFound />;
    }

    if (status === 403 && courseId) {
      return (
        <div className="card">
          <EmptyState
            icon={Lock}
            title="Enrollment required"
            description="You need to enroll in this course before taking its exam."
            action={
              <Link to={`/courses/${courseId}`} className="btn btn-primary">
                Go to course page
              </Link>
            }
          />
        </div>
      );
    }

    return (
      <div className="card">
        <EmptyState
          icon={AlertCircle}
          title="Could not load exam"
          description={getApiErrorMessage(error)}
          action={
            <button type="button" className="btn btn-secondary" onClick={() => refetch()}>
              Try again
            </button>
          }
        />
      </div>
    );
  }

  if (!overview) {
    return <CourseNotFound />;
  }

  if (phase === "intro") {
    if (overview.hasPassed) {
      return <Navigate to={resultPath} replace />;
    }

    return (
      <ExamIntro
        overview={overview}
        isStarting={startMutation.isPending}
        startError={startMutation.isError ? getApiErrorMessage(startMutation.error) : null}
        onStart={handleStart}
      />
    );
  }

  if (phase === "cancelled") {
    return <ExamCancelled maxWarnings={maxFocusLosses} resultPath={resultPath} />;
  }

  if (!attempt) return null;

  const questions = attempt.questions;
  const total = questions.length;
  const answered = questions.filter((q) => Boolean(answers[q.questionId])).length;

  return (
    <div className="mx-auto max-w-2xl pb-12">
      <ExamHeader
        courseTitle={attempt.courseTitle}
        answered={answered}
        total={total}
        warnings={guard.warnings}
        maxWarnings={maxFocusLosses}
        hasTimeLimit={hasTimeLimit}
        remainingMs={remainingMs}
      />

      <ol className="mt-6 space-y-5">
        {questions.map((q, index) => (
          <QuestionCard
            key={q.questionId}
            question={q}
            index={index}
            total={total}
            selectedAnswerId={answers[q.questionId] ?? null}
            missing={showUnanswered && !answers[q.questionId]}
            onSelect={(answerId) => handleSelectAnswer(q.questionId, answerId)}
          />
        ))}
      </ol>

      {submitMutation.isError && (
        <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {getApiErrorMessage(submitMutation.error)}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line px-5 pt-6 sm:px-6">
        <span className="text-sm text-muted">
          {answered} of {total} answered
        </span>
        <button
          type="button"
          disabled={submitMutation.isPending}
          className="btn btn-primary w-full px-6 sm:w-auto"
          onClick={() => setConfirmOpen(true)}
        >
          {submitMutation.isPending ? "Submitting..." : "Submit exam"}
        </button>
      </div>

      <FocusWarningDialog
        open={guard.warningOpen}
        onClose={guard.dismissWarning}
        count={guard.warnings}
        limit={maxFocusLosses}
      />
      <ExamLeaveDialog
        open={guard.leaveDialogOpen}
        onStay={guard.stay}
        onLeave={guard.leaveAnyway}
      />
      <SubmitDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        total={total}
        unanswered={total - answered}
        onReview={reviewUnanswered}
        onSubmit={handleSubmit}
      />
    </div>
  );
}