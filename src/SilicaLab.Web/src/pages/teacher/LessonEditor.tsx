import MDEditor from "@uiw/react-md-editor";
import { isAxiosError } from "axios";
import { AlertCircle } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import CourseNotFound from "../../components/course/CourseNotFound";
import LessonVideo from "../../components/lesson/LessonVideo";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import Field from "../../components/ui/Field";
import PageHeader from "../../components/ui/PageHeader";
import { useNavigationGuard } from "../../hooks/useNavigationGuard";
import { validateVideoUrl } from "../../lib/video";
import { useCourseDetails } from "../../queries/courses.query";
import {
  useCreateLesson,
  useLessonDetail,
  useUpdateLesson,
} from "../../queries/lesson.query";

export default function LessonEditor() {
  const { id, lessonId } = useParams(); // id = course id
  const navigate = useNavigate();
  const isNew = lessonId === "new";
  const coursePath = `/teach/courses/${id}`;

  const {
    data: course,
    isLoading: isCourseLoading,
    isError: isCourseError,
    error: courseError,
    refetch: refetchCourse,
  } = useCourseDetails(id);

  const {
    data: lesson,
    isLoading: isLessonLoading,
    isError: isLessonError,
    error: lessonError,
    refetch: refetchLesson,
  } = useLessonDetail(id, isNew ? undefined : lessonId);

  const createMutation = useCreateLesson(id ?? "");
  const updateMutation = useUpdateLesson(id ?? "", lessonId ?? "");

  const [initializedKey, setInitializedKey] = useState<string | null>(null);
  const [initial, setInitial] = useState({
    title: "",
    content: "",
    videoUrl: "",
  });
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoTouched, setVideoTouched] = useState(false);

  useEffect(() => {
    if (isNew && initializedKey !== "new") {
      const empty = {
        title: "",
        content: "",
        videoUrl: "",
      };
      setInitial(empty);
      setTitle(empty.title);
      setContent(empty.content);
      setVideoUrl(empty.videoUrl);
      setInitializedKey("new");
    } else if (!isNew && lesson && initializedKey !== lesson.id) {
      const loaded = {
        title: lesson.title,
        content: lesson.content,
        videoUrl: lesson.videoUrl ?? "",
      };
      setInitial(loaded);
      setTitle(loaded.title);
      setContent(loaded.content);
      setVideoUrl(loaded.videoUrl);
      setInitializedKey(lesson.id);
    }
  }, [isNew, lesson, initializedKey]);

  const videoError = validateVideoUrl(videoUrl);
  const dirty =
    title !== initial.title ||
    content !== initial.content ||
    videoUrl !== initial.videoUrl;
  const guard = useNavigationGuard(dirty);

  const isLoading = isCourseLoading || (!isNew && isLessonLoading);

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6" aria-busy="true">
        <div className="h-12 w-64 rounded-lg bg-surface-muted" />
        <div className="h-96 rounded-lg bg-surface-muted" />
      </div>
    );
  }

  if (isCourseError) {
    const status = isAxiosError(courseError)
      ? courseError.response?.status
      : undefined;
    if (status === 404 || status === 403) {
      return <CourseNotFound backTo="/teach/courses" backLabel="My courses" />;
    }

    return (
      <div className="card">
        <EmptyState
          icon={AlertCircle}
          title="Could not load course"
          description={getApiErrorMessage(courseError)}
          action={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => refetchCourse()}
            >
              Try again
            </button>
          }
        />
      </div>
    );
  }

  if (!course || !id) {
    return <CourseNotFound backTo="/teach/courses" backLabel="My courses" />;
  }

  if (!isNew && isLessonError) {
    const status = isAxiosError(lessonError)
      ? lessonError.response?.status
      : undefined;
    if (status === 404 || status === 403) {
      return (
        <div className="card">
          <EmptyState
            icon={AlertCircle}
            title="Lesson not found"
            description="This lesson may have been deleted or you do not have permission to edit it."
            action={
              <Link to={coursePath} className="btn btn-secondary">
                Back to course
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
          title="Could not load lesson"
          description={getApiErrorMessage(lessonError)}
          action={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => refetchLesson()}
            >
              Try again
            </button>
          }
        />
      </div>
    );
  }

  if (!isNew && !lesson) {
    return (
      <div className="card">
        <EmptyState
          icon={AlertCircle}
          title="Lesson not found"
          description="This lesson could not be found in the course."
          action={
            <Link to={coursePath} className="btn btn-secondary">
              Back to course
            </Link>
          }
        />
      </div>
    );
  }

  const readOnly = course.status === "Suspended";
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const activeError = createMutation.error ?? updateMutation.error;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (readOnly || isSaving || videoError) return;

    const payload = {
      title: title.trim(),
      content: content.trim(),
      videoUrl: videoUrl.trim() ? videoUrl.trim() : null,
    };

    if (isNew) {
      await createMutation.mutateAsync(payload);
    } else if (lessonId) {
      await updateMutation.mutateAsync(payload);
    }

    guard.allowLeaving();
    navigate(coursePath);
  }

  return (
    <>
      <PageHeader
        title={isNew ? "New lesson" : "Edit lesson"}
        description="Write the lesson in Markdown. File uploads are not available."
      />

      {activeError && (
        <p role="alert" className="alert alert-danger mb-6">
          {getApiErrorMessage(activeError)}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <fieldset disabled={readOnly || isSaving} className="min-w-0 space-y-5">
          <Field label="Title">
            {(control) => (
              <input
                {...control}
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={150}
                required
              />
            )}
          </Field>

          <div data-color-mode="light">
            <label htmlFor="lesson-content" className="label">
              Content
            </label>
            <MDEditor
              value={content}
              onChange={(value) => setContent(value ?? "")}
              preview={readOnly ? "preview" : "edit"}
              height={320}
              visibleDragbar
              textareaProps={{
                id: "lesson-content",
                required: true,
                disabled: readOnly || isSaving,
              }}
            />
          </div>

          <Field
            label="Video URL (optional)"
            hint="Only YouTube and Vimeo links are accepted."
            error={videoTouched ? videoError : null}
          >
            {(control) => (
              <input
                {...control}
                type="url"
                className="input"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                onBlur={() => setVideoTouched(true)}
                placeholder="https://www.youtube.com/watch?v=..."
              />
            )}
          </Field>
          {videoUrl && !videoError && (
            <LessonVideo url={videoUrl} title={title || "Preview"} />
          )}
        </fieldset>

        <div className="flex-row justify-between gap-3">
          <div className="flex gap-4">
            {!readOnly && (
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSaving || !!videoError || !content.trim()}
              >
                {isSaving ? "Saving..." : "Save lesson"}
              </button>
            )}
            <Link to={coursePath} className="btn btn-secondary">
              {readOnly ? "Back to course" : "Cancel"}
            </Link>
          </div>
          {dirty && !readOnly && (
            <span className="text-sm text-red-500">Unsaved changes</span>
          )}
        </div>
      </form>

      <ConfirmDialog
        open={guard.blocked}
        title="Discard unsaved changes?"
        tone="danger"
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={guard.leave}
        onCancel={guard.stay}
      >
        <p>
          You have changes in this lesson that are not saved. If you leave now,
          they will be lost.
        </p>
      </ConfirmDialog>
    </>
  );
}
