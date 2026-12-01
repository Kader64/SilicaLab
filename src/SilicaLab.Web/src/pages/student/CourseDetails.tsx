import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  PlayCircle,
  User,
  Users,
} from "lucide-react";
import { isAxiosError } from "axios";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import CourseNotFound from "../../components/course/CourseNotFound";
import Breadcrumbs from "../../components/ui/Breadcrumbs";
import ProgressBar from "../../components/ui/ProgressBar";
import { useAuth } from "../../context/AuthContext";
import { formatDate, pluralize } from "../../lib/format";
import { queryClient } from "../../lib/queryClient";
import {
  courseKeys,
  useCourseDetails,
  useEnrollInCourse,
} from "../../queries/courses.query";

const levelSubtitles: Record<string, string> = {
  Beginner: "No prior experience required",
  Intermediate: "Recommended for learners with basics",
  Advanced: "Deep dive for experienced practitioners",
};

export default function CourseDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const { data: course, isLoading, isError, error } = useCourseDetails(id);
  const enrollMutation = useEnrollInCourse(id ?? "");

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl animate-pulse space-y-6">
        <div className="h-5 w-48 rounded bg-line" />
        <div className="h-44 w-full rounded-lg bg-line" />
        <div className="h-24 w-full rounded-lg bg-line" />
        <div className="h-64 w-full rounded-lg bg-line" />
      </div>
    );
  }

  if (isError && isAxiosError(error) && error.response?.status === 404) {
    return <CourseNotFound />;
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl py-12 text-center">
        <p className="text-lg font-semibold text-ink">
          {getApiErrorMessage(error, "Failed to load course details.")}
        </p>
      </div>
    );
  }

  if (!course) {
    return <CourseNotFound />;
  }

  const progress = course.studentProgress;
  const isEnrolled = progress !== null;
  const totalLessons = course.lessons.length;
  const doneLessons = progress?.completedLessonsCount ?? 0;
  const completedIds = new Set(progress?.completedLessonIds ?? []);
  const progressPercent =
    totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;

  const nextLesson =
    course.lessons.find((l) => !completedIds.has(l.id)) ?? course.lessons[0];

  const lessonPath = (lessonId: string) =>
    `/learn/${course.id}?lesson=${lessonId}`;

  const canEnroll = user?.role === "Student" || user?.role === "Teacher";
  const isOwner = user?.id === course.teacherId;

  const handleEnrollClick = () => {
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    const firstLesson = course.lessons[0];

    enrollMutation.mutate(undefined, {
      onSuccess: () => {
        navigate(
          firstLesson ? lessonPath(firstLesson.id) : `/learn/${course.id}`,
        );
      },
      onError: (err) => {
        if (isAxiosError(err) && err.response?.status === 409) {
          queryClient.invalidateQueries({
            queryKey: courseKeys.detail(course.id),
          });
        }
      },
    });
  };

  return (
    <div className="mx-auto max-w-5xl pb-12">
      <Breadcrumbs
        items={[{ label: "Courses", to: "/courses" }, { label: course.title }]}
      />

      {course.status !== "Published" && (
        <div
          className={`mt-5 flex items-start gap-3 ${
            course.status === "Suspended"
              ? "alert alert-danger"
              : "alert alert-warning"
          }`}
        >
          <AlertTriangle
            size={18}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          <div>
            <p className="font-semibold">Course status: {course.status}</p>
            {course.suspensionReason && (
              <p className="mt-0.5 text-xs">{course.suspensionReason}</p>
            )}
          </div>
        </div>
      )}

      {/* HEADER SECTION */}
      <section className="mt-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="page-title">{course.title}</h1>
          <span className="badge bg-accent-soft text-accent-dark">
            {course.category}
          </span>
          {course.status !== "Published" && (
            <span
              className={`badge ${
                course.status === "Suspended" ? "badge-danger" : "badge-warning"
              }`}
            >
              {course.status}
            </span>
          )}
        </div>

        <p className="mt-3 text-base leading-relaxed text-body sm:text-lg">
          {course.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-body">
          <span className="flex items-center gap-1.5">
            <User size={16} aria-hidden="true" className="text-muted" />
            Instructor:{" "}
            <strong className="font-semibold text-ink">{course.teacher}</strong>
          </span>

          <span className="flex items-center gap-1.5 text-muted">
            <Calendar size={15} aria-hidden="true" />
            {course.publishedAt
              ? `Published ${formatDate(course.publishedAt)}`
              : `Created ${formatDate(course.createdAt)}`}
            {course.updatedAt !== course.createdAt &&
              ` • Updated ${formatDate(course.updatedAt)}`}
          </span>

          {isEnrolled && (
            <span className="text-muted">
              Enrolled {formatDate(progress.enrolledAt)}
            </span>
          )}
        </div>

        {/* PRIMARY CTA */}
        <div className="mt-6">
          {isEnrolled ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {progress.hasPassedExam && progress.certificateCode ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to={`/verify/${progress.certificateCode}`}
                    className="btn btn-primary btn-lg"
                  >
                    <Award size={18} aria-hidden="true" />
                    View certificate
                  </Link>
                  {nextLesson && (
                    <Link
                      to={lessonPath(nextLesson.id)}
                      className="btn btn-secondary btn-lg"
                    >
                      Review lessons
                    </Link>
                  )}
                </div>
              ) : progress.isExamUnlocked && course.exam ? (
                <Link
                  to={`/learn/${course.id}/exam`}
                  className="btn btn-primary btn-lg"
                >
                  Take final exam
                </Link>
              ) : (
                nextLesson && (
                  <Link
                    to={lessonPath(nextLesson.id)}
                    className="btn btn-primary btn-lg"
                  >
                    {doneLessons === 0 ? "Start learning" : "Continue learning"}
                  </Link>
                )
              )}

              <div className="card w-full max-w-xs px-4 py-2.5">
                <ProgressBar
                  done={doneLessons}
                  total={totalLessons}
                  valueLabel={`${progressPercent}%`}
                />
              </div>
            </div>
          ) : (
            <div>
              {enrollMutation.isError && (
                <p className="alert alert-danger mb-3 max-w-md">
                  {getApiErrorMessage(enrollMutation.error)}
                </p>
              )}

              {isOwner ? (
                <Link
                  to={`/teach/courses/${course.id}`}
                  className="btn btn-primary btn-lg"
                >
                  Manage your course
                </Link>
              ) : !user || canEnroll ? (
                <button
                  type="button"
                  disabled={enrollMutation.isPending}
                  className="btn btn-primary flex-col items-start px-8 py-3.5 text-left"
                  onClick={handleEnrollClick}
                >
                  <span className="text-base font-bold">
                    {enrollMutation.isPending
                      ? "Enrolling..."
                      : "Enroll for free"}
                  </span>
                  <span className="text-xs font-normal opacity-90">
                    Starts immediately • Full self-paced access
                  </span>
                </button>
              ) : (
                <p className="text-sm text-muted">
                  Admin accounts cannot enroll in courses.
                </p>
              )}
            </div>
          )}

          <p className="mt-3 flex items-center gap-1.5 text-sm text-body">
            <Users size={15} aria-hidden="true" className="text-muted" />
            <span>
              <strong className="font-semibold text-ink">
                {course.enrolledStudentsCount.toLocaleString()}
              </strong>{" "}
              {pluralize(course.enrolledStudentsCount, "student")} already
              enrolled
            </span>
          </p>
        </div>
      </section>

      {/* 4-COLUMN HIGHLIGHTS BAR */}
      <section
        aria-label="Course highlights"
        className="card mt-8 grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
      >
        <div className="p-5">
          <div className="flex items-center gap-2 font-bold text-ink">
            <BookOpen
              size={18}
              aria-hidden="true"
              className="text-accent-dark"
            />
            <span>
              {totalLessons} {pluralize(totalLessons, "lesson")}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Structured step-by-step lessons with practical examples
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 font-bold text-ink">
            <BarChart3
              size={18}
              aria-hidden="true"
              className="text-accent-dark"
            />
            <span>{course.level} level</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {levelSubtitles[course.level] ?? "Structured curriculum"}
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 font-bold text-ink">
            <Award size={18} aria-hidden="true" className="text-accent-dark" />
            <span>
              {course.exam ? "Verified certificate" : "Self-paced access"}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {course.exam
              ? `Pass with ${course.exam.passMarkPercent}% to earn a shareable PDF certificate`
              : "Complete all lessons at your own pace"}
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 font-bold text-ink">
            <Clock size={18} aria-hidden="true" className="text-accent-dark" />
            <span>Flexible schedule</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Learn anytime, anywhere with lifetime progress tracking
          </p>
        </div>
      </section>

      {/* COURSE CONTENT + MATCHING FINAL EXAM ROW */}
      <section id="course-content" className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="section-title">Course content</h2>
          <p className="text-sm text-muted">
            {totalLessons} {pluralize(totalLessons, "lesson")}
            {course.exam ? " • 1 final exam" : ""}
          </p>
        </div>

        <ol className="card mt-4 divide-y divide-line">
          {course.lessons.map((lesson) => {
            const isLessonCompleted = completedIds.has(lesson.id);

            return (
              <li
                key={lesson.id}
                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-page"
              >
                <span className="w-6 text-sm font-semibold tabular-nums text-muted">
                  {lesson.order}
                </span>

                <div className="min-w-0 flex-1">
                  {isEnrolled ? (
                    <Link
                      to={lessonPath(lesson.id)}
                      className="text-base font-semibold text-ink hover:text-accent-dark"
                    >
                      {lesson.title}
                    </Link>
                  ) : (
                    <span className="text-base font-semibold text-ink">
                      {lesson.title}
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3 text-sm text-muted">
                  {lesson.hasVideo && (
                    <span className="flex items-center gap-1">
                      <PlayCircle size={14} aria-hidden="true" /> Video
                    </span>
                  )}

                  {isEnrolled && isLessonCompleted && (
                    <CheckCircle2
                      size={16}
                      aria-label="Completed"
                      className="text-accent-dark"
                    />
                  )}
                </div>
              </li>
            );
          })}

          {course.exam && (
            <li
              id="final-exam"
              className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-page"
            >
              <span className="flex w-6 items-center text-accent-dark">
                <ClipboardCheck size={18} aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
                <span className="text-base font-semibold text-ink">
                  Final exam
                </span>
                <span className="ml-2.5 text-sm text-muted">
                  {course.exam.questionCount}{" "}
                  {pluralize(course.exam.questionCount, "question")} • Pass mark{" "}
                  {course.exam.passMarkPercent}%
                  {course.exam.timeLimitMinutes
                    ? ` • ${course.exam.timeLimitMinutes} min`
                    : ""}
                  {course.exam.maxAttempts
                    ? ` • Max ${course.exam.maxAttempts} ${pluralize(course.exam.maxAttempts, "attempt")}`
                    : ""}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-3 text-sm text-muted">
                {progress?.hasPassedExam ? (
                  <>
                    <span className="flex items-center gap-1 font-medium text-accent-dark">
                      <CheckCircle2 size={16} aria-hidden="true" />
                      Passed
                    </span>
                    {progress.certificateCode && (
                      <Link
                        to={`/verify/${progress.certificateCode}`}
                        className="btn btn-secondary btn-sm"
                      >
                        Certificate ({progress.certificateCode})
                      </Link>
                    )}
                  </>
                ) : progress?.isExamUnlocked ? (
                  <Link
                    to={`/learn/${course.id}/exam`}
                    className="btn btn-primary btn-sm"
                  >
                    Take exam
                  </Link>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Lock size={14} aria-hidden="true" />
                    {isEnrolled
                      ? `${doneLessons}/${totalLessons} completed`
                      : "Unlocks after all lessons"}
                  </span>
                )}
              </div>
            </li>
          )}
        </ol>
      </section>
    </div>
  );
}