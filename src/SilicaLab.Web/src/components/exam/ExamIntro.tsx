import {
  Award,
  Clock,
  ListChecks,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  Target,
  type LucideIcon,
} from "lucide-react";
import { Fragment } from "react";
import { Link } from "react-router-dom";
import type { StudentExamOverviewDto } from "../../types/exams";
import CourseCover from "../course/CourseCover";

type Props = {
  overview: StudentExamOverviewDto;
  isStarting: boolean;
  startError?: string | null;
  onStart: () => void;
};

function Stat({ icon: Icon, value, label }: { icon: LucideIcon; value: string; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-dark">
        <Icon size={20} aria-hidden="true" />
      </span>
      <div>
        <p className="whitespace-nowrap text-lg font-extrabold leading-tight text-ink">{value}</p>
        <p className="whitespace-nowrap text-xs font-medium text-muted">{label}</p>
      </div>
    </div>
  );
}

export default function ExamIntro({ overview, isStarting, startError, onStart }: Props) {
  const {
    courseId,
    courseTitle,
    activeQuestionsCount,
    timeLimitMinutes,
    passMarkPercent,
    maxAttempts,
    attemptsUsed,
    remainingAttempts,
    maxFocusLosses,
    isUnlocked,
    completedLessons,
    totalLessons,
    canStartNewAttempt,
    activeAttemptId,
    hasPassed,
    certificateCode,
  } = overview;

  const nextAttemptNumber = activeAttemptId ? attemptsUsed : attemptsUsed + 1;
  const canLaunch = Boolean(activeAttemptId) || canStartNewAttempt;

  const stats = [
    { icon: ListChecks, value: String(activeQuestionsCount), label: "Questions" },
    {
      icon: Clock,
      value: timeLimitMinutes ? `${timeLimitMinutes} min` : "No limit",
      label: "Time limit",
    },
    { icon: Target, value: `${passMarkPercent}%`, label: "Pass mark" },
    {
      icon: RotateCcw,
      value: maxAttempts ? `${Math.min(nextAttemptNumber, maxAttempts)} of ${maxAttempts}` : String(nextAttemptNumber),
      label: maxAttempts ? "Attempt" : "Attempt (unlimited)",
    },
  ];

  return (
    <div className="mx-auto max-w-3xl pb-12">
      <div className="card-feature overflow-hidden">
        <div className="group">
          <CourseCover cover={overview} className="h-48">
            <div className="absolute inset-0 bg-linear-to-t from-black/55 via-black/15 to-transparent" />
            <div className="absolute bottom-0 left-0 p-6 text-white sm:p-8">
              <p className="text-sm font-semibold text-white/90">{courseTitle}</p>
              <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Final exam</h1>
            </div>
          </CourseCover>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-5 px-6 py-6 sm:px-8 md:flex md:items-center md:justify-between">
          {stats.map((stat, i) => (
            <Fragment key={stat.label}>
              {i > 0 && <span aria-hidden="true" className="hidden h-10 w-px bg-line md:block" />}
              <Stat {...stat} />
            </Fragment>
          ))}
        </div>

        <div className="flex items-start gap-3 border-y border-warning/20 bg-warning-soft px-6 py-5 sm:px-8">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-warning">
            <ShieldAlert size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="font-bold text-ink">Exam integrity</p>
            <p className="mt-1 text-sm leading-relaxed text-body">
              Keep this page in focus for the whole exam. Each time you switch to another tab or window, a warning is
              recorded on the server. After {maxFocusLosses} warnings, the attempt is cancelled and marked as failed.
            </p>
          </div>
        </div>

        {hasPassed && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-accent-soft/50 px-6 py-4 sm:px-8">
            <p className="flex items-center gap-2 text-sm font-semibold text-accent-dark">
              <Award size={18} aria-hidden="true" />
              You have already passed this exam{certificateCode ? ` (${certificateCode})` : ""}.
            </p>
            <Link to="/certificates" className="btn btn-secondary btn-sm">
              View certificate
            </Link>
          </div>
        )}

        {!isUnlocked && (
          <div className="flex items-center gap-3 border-b border-line px-6 py-4 text-sm text-muted sm:px-8">
            <Lock size={16} aria-hidden="true" className="shrink-0" />
            <span>
              Complete all lessons ({completedLessons}/{totalLessons} done) to unlock this exam.
            </span>
          </div>
        )}

        {startError && (
          <div className="border-b border-line bg-red-50 px-6 py-3 text-sm text-red-700 sm:px-8">
            {startError}
          </div>
        )}

        <div className="flex flex-col-reverse items-stretch gap-3 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Link to={isUnlocked ? "/my-learning" : `/learn/${courseId}`} className="btn btn-ghost sm:-ml-4">
            {isUnlocked ? "Not now" : "Back to lessons"}
          </Link>

          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-4">
            {canLaunch ? (
              <>
                <span className="text-center text-sm text-muted">
                  {activeAttemptId
                    ? "You have an attempt in progress."
                    : timeLimitMinutes
                      ? "The timer starts immediately."
                      : "Starting uses up an attempt."}
                </span>
                <button
                  type="button"
                  disabled={isStarting}
                  className="btn btn-primary btn-lg"
                  onClick={onStart}
                >
                  <Play size={18} />
                  {isStarting
                    ? "Loading..."
                    : activeAttemptId
                      ? "Resume exam"
                      : "Start exam"}
                </button>
              </>
            ) : (
              <span className="text-center text-sm font-semibold text-muted">
                {remainingAttempts === 0
                  ? "No attempts left"
                  : !isUnlocked
                    ? "Exam locked"
                    : "Exam unavailable"}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}