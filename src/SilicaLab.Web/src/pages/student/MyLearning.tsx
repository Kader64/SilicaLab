import { AlertCircle, Award, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import CourseCover from "../../components/course/CourseCover";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import ProgressBar from "../../components/ui/ProgressBar";
import { useMyEnrollments } from "../../queries/enrollments.query";

export default function MyLearning() {
  const {
    data: enrollments = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useMyEnrollments();

  if (isLoading) {
    return (
      <>
        <PageHeader
          title="My learning"
          description="Pick up where you left off."
        />
        <ul
          className="space-y-4"
          aria-busy="true"
          aria-label="Loading enrollments"
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <li
              key={i}
              className="card-feature h-36 animate-pulse bg-surface-muted"
            />
          ))}
        </ul>
      </>
    );
  }
  
  if (isError) {
    return (
      <>
        <PageHeader title="My learning" />
        <div className="card">
          <EmptyState
            icon={AlertCircle}
            title="Could not load your courses"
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
      </>
    );
  }

  if (enrollments.length === 0) {
    return (
      <>
        <PageHeader title="My learning" />
        <div className="card">
          <EmptyState
            icon={GraduationCap}
            title="You have not enrolled in any course yet"
            description="Pick a course and your progress will show up here."
            action={
              <Link to="/courses" className="btn btn-primary">
                Browse courses
              </Link>
            }
          />
        </div>
      </>
    );
  }
  return (
    <>
      <PageHeader
        title="My learning"
        description="Pick up where you left off."
      />
      <ul className="space-y-4">
        {enrollments.map((item) => {
          const progress =
            item.totalLessons > 0
              ? Math.min(
                  100,
                  Math.round((item.completedLessons / item.totalLessons) * 100),
                )
              : 0;
          return (
            <li
              key={item.enrollmentId}
              className="card-feature card-interactive group flex flex-col overflow-hidden sm:flex-row"
            >
              <CourseCover
                cover={item}
                className="h-32 sm:h-auto sm:w-56 sm:shrink-0"
              />
              <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-ink">
                      <Link to={`/courses/${item.courseId}`}>{item.title}</Link>
                    </h2>
                    {item.hasPassedExam && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-dark">
                        <Award size={12} aria-hidden="true" /> Certified
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-muted">
                    By {item.teacher} · {item.completedLessons} /{" "}
                    {item.totalLessons} lessons
                  </p>
                  <div className="mt-4 max-w-sm">
                    <ProgressBar
                      done={item.completedLessons}
                      total={item.totalLessons}
                      valueLabel={`${progress}%`}
                      label={`Progress in ${item.title}`}
                    />
                  </div>
                </div>
                <Link
                  to={
                    item.totalLessons > 0
                      ? `/learn/${item.courseId}`
                      : `/courses/${item.courseId}`
                  }
                  className="btn btn-primary w-full sm:w-44"
                >
                  {progress === 0
                    ? "Start learning"
                    : progress === 100
                      ? "Review course"
                      : "Continue"}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
