import { CheckCircle2, Circle, ClipboardCheck, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "../../lib/cn";
import { pluralize } from "../../lib/format";
import type { LessonDetailDto } from "../../types/lessons";
import { lessonLink } from "./lessonLink";

export type LessonListProps = {
  lessons: LessonDetailDto[];
  currentId: string;
  completedIds: Set<string>;
  remaining: number;
  examPath: string;
  hasPassedExam?: boolean;
  onNavigate?: () => void;
};

function LessonRow({
  lesson,
  isCurrent,
  isDone,
  onNavigate,
}: {
  lesson: LessonDetailDto;
  isCurrent: boolean;
  isDone: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      to={lessonLink(lesson.id)}
      onClick={onNavigate}
      aria-current={isCurrent ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors",
        isCurrent
          ? "bg-accent-soft font-semibold text-accent-dark"
          : "text-body hover:bg-line/60 hover:text-ink",
      )}
    >
      {isDone ? (
        <CheckCircle2
          size={17}
          aria-label="Completed"
          className="shrink-0 text-success"
        />
      ) : (
        <Circle
          size={17}
          aria-hidden="true"
          className={cn(
            "shrink-0 transition-colors",
            isCurrent ? "text-accent-dark" : "text-muted group-hover:text-ink",
          )}
        />
      )}
      <span>
        {lesson.order}. {lesson.title}
      </span>
    </Link>
  );
}

function ExamRow({remaining, examPath, hasPassedExam = false, onNavigate,}: { remaining: number; examPath: string; hasPassedExam?: boolean; onNavigate?: () => void;}) {
  if (hasPassedExam) {
    return (
      <Link
        to={`${examPath}/result`}
        onClick={onNavigate}
        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-success transition-colors hover:bg-success-soft"
      >
        <span className="flex items-center gap-3">
          <CheckCircle2 size={17} aria-hidden="true" className="shrink-0" />
          Final exam
        </span>
        <span className="text-xs font-medium">Passed</span>
      </Link>
    );
  }

  if (remaining === 0) {
    return (
      <Link
        to={examPath}
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-semibold text-accent-dark transition-colors hover:bg-accent-soft"
      >
        <ClipboardCheck size={17} aria-hidden="true" className="shrink-0" />
        Final exam
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3 px-2.5 py-2 text-sm text-muted">
      <Lock size={17} aria-hidden="true" className="shrink-0" />
      <span>
        Final exam
        <span className="ml-2 text-xs">
          {remaining} {pluralize(remaining, "lesson")} left
        </span>
      </span>
    </div>
  );
}

export default function LessonList({
  lessons,
  currentId,
  completedIds,
  remaining,
  examPath,
  hasPassedExam = false,
  onNavigate,
}: LessonListProps) {
  return (
    <ul className="space-y-0.5">
      {lessons.map((lesson) => (
        <li key={lesson.id}>
          <LessonRow
            lesson={lesson}
            isCurrent={lesson.id === currentId}
            isDone={completedIds.has(lesson.id)}
            onNavigate={onNavigate}
          />
        </li>
      ))}
      <li>
        <ExamRow
          remaining={remaining}
          examPath={examPath}
          hasPassedExam={hasPassedExam}
          onNavigate={onNavigate}
        />
      </li>
    </ul>
  );
}
