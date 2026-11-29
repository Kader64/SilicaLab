import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  PlayCircle,
  User,
} from "lucide-react";
import { isAxiosError } from "axios";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import CourseNotFound from "../../components/course/CourseNotFound";
import Breadcrumbs from "../../components/ui/Breadcrumbs";
import DescriptionList from "../../components/ui/DescriptionList";
import ProgressBar from "../../components/ui/ProgressBar";
import { useAuth } from "../../context/AuthContext";
import { pluralize } from "../../lib/format";
import {
  courseKeys,
  useCourseDetails,
  useEnrollInCourse,
} from "../../queries/courses.query";
import { queryClient } from "../../lib/queryClient";

export default function CourseDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const { data: course, isLoading, isError, error } = useCourseDetails(id);
  const enrollMutation = useEnrollInCourse(id ?? "");

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-5 w-48 rounded bg-line" />
        <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-4">
            <div className="h-10 w-3/4 rounded bg-line" />
            <div className="h-20 w-full rounded bg-line" />
            <div className="mt-8 h-64 w-full rounded-xl bg-line" />
          </div>
          <div className="h-72 rounded-xl bg-line" />
        </div>
      </div>
    );
  }

  if (
    !course ||
    (isError && isAxiosError(error) && error.response?.status === 404)
  ) {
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

  const totalLessons = course.totalLessonsCount;
  const doneLessons = course.completedLessonsCount;
  const progressPercent =
    totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;

  const nextLesson =
    course.lessons.find((l) => !l.isCompleted) ?? course.lessons[0];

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
    <div>
      <Breadcrumbs
        items={[{ label: "Courses", to: "/courses" }, { label: course.title }]}
      />

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <h1 className="page-title">{course.title}</h1>
          <p className="mt-3 text-lg leading-relaxed text-body">
            {course.description}
          </p>

          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted">
            <li className="flex items-center gap-2">
              <User size={16} aria-hidden="true" /> {course.teacher}
            </li>
            <li className="flex items-center gap-2">
              <BarChart3 size={16} aria-hidden="true" /> {course.level}
            </li>
            <li className="flex items-center gap-2">
              <BookOpen size={16} aria-hidden="true" /> {totalLessons}{" "}
              {pluralize(totalLessons, "lesson")}
            </li>
          </ul>

          <h2 className="section-title mt-10">Course content</h2>
          <ol className="card mt-4 divide-y divide-line">
            {course.lessons.map((lesson) => (
              <li key={lesson.id} className="flex items-center gap-4 px-5 py-4">
                <span className="w-6 text-sm font-semibold tabular-nums text-muted">
                  {lesson.order}
                </span>
                <span className="flex-1 font-semibold text-ink">
                  {course.isEnrolled ? (
                    <Link
                      to={lessonPath(lesson.id)}
                      className="hover:text-accent-dark"
                    >
                      {lesson.title}
                    </Link>
                  ) : (
                    lesson.title
                  )}
                </span>
                <div className="flex items-center gap-3 text-sm text-muted">
                  {lesson.hasVideo && (
                    <span className="flex items-center gap-1">
                      <PlayCircle size={14} aria-hidden="true" /> Video
                    </span>
                  )}
                  {course.isEnrolled && lesson.isCompleted && (
                    <CheckCircle2
                      size={16}
                      aria-label="Completed"
                      className="text-accent-dark"
                    />
                  )}
                </div>
              </li>
            ))}

            {course.hasExam && (
              <li className="flex items-center gap-4 bg-page px-5 py-4">
                <ClipboardCheck
                  size={18}
                  aria-hidden="true"
                  className="ml-1 text-accent-dark"
                />
                <span className="flex-1 font-semibold text-ink">
                  Final exam
                </span>
                <span className="text-sm text-muted">
                  {totalLessons > 0 && doneLessons >= totalLessons
                    ? "Unlocked"
                    : "Unlocks after all lessons"}
                </span>
              </li>
            )}
          </ol>
        </div>

        <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
          <div className="card-feature p-6">
            {course.isEnrolled ? (
              <>
                <p className="eyebrow">Your progress</p>
                <div className="mt-3">
                  <ProgressBar
                    done={doneLessons}
                    total={totalLessons}
                    valueLabel={`${progressPercent}%`}
                  />
                </div>
                {nextLesson && (
                  <Link
                    to={lessonPath(nextLesson.id)}
                    className="btn btn-primary mt-5 w-full"
                  >
                    {doneLessons === 0
                      ? "Start learning"
                      : doneLessons >= totalLessons && course.hasExam
                        ? "Review & take exam"
                        : "Continue learning"}
                  </Link>
                )}
              </>
            ) : (
              <>
                <p className="text-2xl font-extrabold text-ink">Free</p>
                <p className="mt-1 text-sm text-muted">
                  {course.hasExam
                    ? "Includes certificate upon passing the exam."
                    : "Self-paced access to all course lessons."}
                </p>

                <DescriptionList
                  className="mt-4"
                  items={[
                    { label: "Students", value: course.studentsCount },
                    { label: "Category", value: course.category },
                    { label: "Level", value: course.level },
                  ]}
                />

                {enrollMutation.isError && (
                  <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {getApiErrorMessage(enrollMutation.error)}
                  </p>
                )}

                {isOwner ? (
                  <Link
                    to={`/teacher/courses/${course.id}`}
                    className="btn btn-secondary mt-5 w-full"
                  >
                    Manage your course
                  </Link>
                ) : !user || canEnroll ? (
                  <button
                    type="button"
                    disabled={enrollMutation.isPending}
                    className="btn btn-primary mt-5 w-full"
                    onClick={handleEnrollClick}
                  >
                    {enrollMutation.isPending
                      ? "Enrolling..."
                      : "Enroll in this course"}
                  </button>
                ) : (
                  <p className="mt-5 text-center text-xs text-muted">
                    Admin accounts cannot enroll in courses.
                  </p>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
