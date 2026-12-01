import { isAxiosError } from "axios";
import { AlertCircle, BookOpen, Lock } from "lucide-react";
import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import CourseNotFound from "../../components/course/CourseNotFound";
import ExamUnlock from "../../components/lesson/ExamUnlock";
import LessonMarkdown from "../../components/lesson/LessonMarkdown";
import LessonNavigation from "../../components/lesson/LessonNavigation";
import LessonSidebar from "../../components/lesson/LessonSidebar";
import LessonVideo from "../../components/lesson/LessonVideo";
import MobileLessonMenu from "../../components/lesson/MobileLessonMenu";
import EmptyState from "../../components/ui/EmptyState";
import { useFocusOnChange } from "../../hooks/useFocusOnChange";
import {
  useCourseLessons,
  useToggleLessonCompletion,
} from "../../queries/lesson.query";

export default function Lesson() {
  const { courseId } = useParams<{ courseId: string }>();
  const [searchParams] = useSearchParams();

  const { data, isLoading, isError, error, refetch } =
    useCourseLessons(courseId);
  const toggleCompletion = useToggleLessonCompletion(courseId ?? "");

  const lessons = data?.lessons ?? [];
  const requestedLessonId = searchParams.get("lesson");
  const currentLesson =
    lessons.find((l) => l.id === requestedLessonId) ?? lessons[0];

  const completedIds = useMemo(
    () => new Set(lessons.filter((l) => l.isCompleted).map((l) => l.id)),
    [lessons],
  );

  const titleRef = useFocusOnChange<HTMLHeadingElement>(
    currentLesson?.id ?? "",
  );

  if (isLoading) {
    return (
      <div
        className="grid animate-pulse gap-8 lg:grid-cols-[18rem_1fr]"
        aria-busy="true"
        aria-label="Loading lesson"
      >
        <div className="hidden space-y-3 lg:block">
          <div className="h-6 w-3/4 rounded bg-surface-muted" />
          <div className="h-3 w-full rounded bg-surface-muted" />
          <div className="mt-4 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-9 rounded-lg bg-surface-muted" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-4 w-24 rounded bg-surface-muted" />
          <div className="h-9 w-2/3 rounded bg-surface-muted" />
          <div className="mt-6 aspect-video w-full rounded-xl bg-surface-muted" />
          <div className="mt-6 space-y-3">
            <div className="h-4 w-full rounded bg-surface-muted" />
            <div className="h-4 w-5/6 rounded bg-surface-muted" />
            <div className="h-4 w-4/6 rounded bg-surface-muted" />
          </div>
        </div>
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
            description="You need to enroll in this course before viewing its lessons."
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
          title="Could not load lessons"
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

  if (!data || !currentLesson) {
    return (
      <div className="card">
        <EmptyState
          icon={BookOpen}
          title="No lessons available yet"
          description="This course does not have any published lessons yet."
          action={
            courseId ? (
              <Link to={`/courses/${courseId}`} className="btn btn-secondary">
                Back to course
              </Link>
            ) : undefined
          }
        />
      </div>
    );
  }

  const index = lessons.findIndex((l) => l.id === currentLesson.id);
  const remaining = Math.max(0, data.totalLessons - completedIds.size);
  const examPath = `/exam/${data.courseId}`;
  const list = {
    lessons,
    currentId: currentLesson.id,
    completedIds,
    remaining,
    examPath,
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      <LessonSidebar courseTitle={data.courseTitle} {...list} />

      <div className="min-w-0 space-y-6">
        <MobileLessonMenu {...list} />

        <section>
          <p className="eyebrow">Lesson {currentLesson.order}</p>
          <h1 ref={titleRef} tabIndex={-1} className="page-title mt-2">
            {currentLesson.title}
          </h1>

          {currentLesson.videoUrl && (
            <LessonVideo
              url={currentLesson.videoUrl}
              title={currentLesson.title}
            />
          )}
          <LessonMarkdown>{currentLesson.content}</LessonMarkdown>

          <LessonNavigation
            prev={lessons[index - 1]}
            next={lessons[index + 1]}
            isCompleted={completedIds.has(currentLesson.id)}
            canUndo={!data.hasPassedExam}
            isPending={toggleCompletion.isPending}
            onComplete={() =>
              toggleCompletion.mutate({
                lessonId: currentLesson.id,
                completed: true,
              })
            }
            onUndo={() =>
              toggleCompletion.mutate({
                lessonId: currentLesson.id,
                completed: false,
              })
            }
          />
          <ExamUnlock
            remaining={remaining}
            examPath={examPath}
            hasPassed={data.hasPassedExam}
          />
        </section>
      </div>
    </div>
  );
}
