import { isAxiosError } from "axios";
import { AlertCircle } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import CourseDetailsForm from "../../components/course/CourseDetailsForm";
import CourseNotFound from "../../components/course/CourseNotFound";
import CoverPicker from "../../components/course/CoverPicker";
import LessonsSection from "../../components/course/LessonsSection";
import PublishPanel, {
  type ChecklistItem,
} from "../../components/course/PublishPanel";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { randomCover } from "../../lib/cover";
import {
  useCourseDetails,
  useCoursePublishCheck,
  useCreateCourse,
  usePublishCourse,
  useUnpublishCourse,
  useUpdateCourse,
} from "../../queries/courses.query";
import type { CourseCoverData, CourseLevel } from "../../types/courses";

const FORM_ID = "course-form";

const NEW_COURSE_CHECKLIST: ChecklistItem[] = [
  { label: "Title and description are filled in", ok: false },
  { label: "At least one lesson", ok: false },
  { label: "The final exam has at least one question", ok: false },
  {
    label: "Every question has 2-6 answers and one correct answer",
    ok: false,
  },
];

export default function CourseEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;

  const {
    data: course,
    isLoading,
    isError,
    error,
    refetch,
  } = useCourseDetails(id);

  const { data: publishCheck } = useCoursePublishCheck(id);

  const createMutation = useCreateCourse();
  const updateMutation = useUpdateCourse(id ?? "");
  const publishMutation = usePublishCourse(id ?? "");
  const unpublishMutation = useUnpublishCourse(id ?? "");

  const [cover, setCover] = useState<CourseCoverData>(() => randomCover());
  const [coverInitializedForId, setCoverInitializedForId] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (course && coverInitializedForId !== course.id) {
      setCover({
        coverType: course.coverType,
        coverGradient: course.coverGradient,
        coverIcon: course.coverIcon,
        thumbnailUrl: course.thumbnailUrl,
      });
      setCoverInitializedForId(course.id);
    }
  }, [course, coverInitializedForId]);

  if (!isNew && isLoading) {
    return (
      <div className="animate-pulse space-y-6" aria-busy="true">
        <div className="h-12 w-64 rounded-lg bg-surface-muted" />
        <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
          <div className="h-96 rounded-lg bg-surface-muted" />
          <div className="h-72 rounded-lg bg-surface-muted" />
        </div>
      </div>
    );
  }

  if (!isNew && isError) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status === 404 || status === 403) {
      return <CourseNotFound backTo="/teach/courses" backLabel="My courses" />;
    }

    return (
      <div className="card">
        <EmptyState
          icon={AlertCircle}
          title="Could not load course"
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

  if (!isNew && !course) {
    return <CourseNotFound backTo="/teach/courses" backLabel="My courses" />;
  }

  const readOnly = course?.status === "Suspended";
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const activeError =
    createMutation.error ??
    updateMutation.error ??
    publishMutation.error ??
    unpublishMutation.error;

  const checklist: ChecklistItem[] = isNew
    ? NEW_COURSE_CHECKLIST
    : (publishCheck?.checklist ?? NEW_COURSE_CHECKLIST);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const payload = {
      title: String(formData.get("title") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      categoryId: String(formData.get("categoryId") ?? ""),
      level: String(formData.get("level") ?? "Beginner") as CourseLevel,
      coverType: cover.coverType,
      coverGradient: cover.coverGradient ?? null,
      coverIcon: cover.coverIcon ?? null,
      thumbnailUrl: cover.thumbnailUrl ?? null,
    };

    if (isNew) {
      const created = await createMutation.mutateAsync(payload);
      navigate(`/teach/courses/${created.id}`, { replace: true });
    } else if (id) {
      await updateMutation.mutateAsync(payload);
    }
  }

  return (
    <>
      <PageHeader
        title={isNew ? "New course" : "Edit course"}
        description={
          isNew
            ? "Fill in the details. You can add lessons after the first save."
            : undefined
        }
      />

      {activeError && (
        <p role="alert" className="alert alert-danger mb-6">
          {getApiErrorMessage(activeError)}
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <form id={FORM_ID} onSubmit={handleSubmit} className="min-w-0">
          <fieldset
            disabled={readOnly || isSaving}
            className="min-w-0 divide-y divide-line"
          >
            <CourseDetailsForm course={course} />
            <CoverPicker cover={cover} onChange={setCover} />
            {!isNew && id && course && (
              <LessonsSection
                courseId={id}
                initialLessons={course.lessons}
                examQuestionCount={course.exam?.questionCount ?? 0}
                readOnly={readOnly}
              />
            )}
          </fieldset>
        </form>

        <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
          <PublishPanel
            status={course?.status ?? "Draft"}
            checklist={checklist}
            suspensionReason={course?.suspensionReason}
            formId={FORM_ID}
            isSaving={isSaving}
            isPublishing={publishMutation.isPending || unpublishMutation.isPending}
            onPublish={() => publishMutation.mutate()}
            onUnpublish={() => unpublishMutation.mutate()}
          />
        </aside>
      </div>
    </>
  );
}