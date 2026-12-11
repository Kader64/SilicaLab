import { isAxiosError } from "axios";
import { AlertCircle, Plus } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import CourseNotFound from "../../components/course/CourseNotFound";
import QuestionEditor, {
  type EditorQuestion,
} from "../../components/examEditor/QuestionEditor";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import Field from "../../components/ui/Field";
import PageHeader from "../../components/ui/PageHeader";
import { useNavigationGuard } from "../../hooks/useNavigationGuard";
import {
  useTeacherExamConfig,
  useUpsertTeacherExam,
} from "../../queries/exam.query";
import type { TeacherExamConfigDto } from "../../types/exams";

const newQuestion = (): EditorQuestion => ({
  id: crypto.randomUUID(),
  text: "",
  answers: [
    { id: crypto.randomUUID(), text: "" },
    { id: crypto.randomUUID(), text: "" },
  ],
  correct: 0,
});

interface ExamFormState {
  passMarkPercent: string;
  maxAttempts: string;
  timeLimitMinutes: string;
  maxFocusLosses: string;
  questions: EditorQuestion[];
}

function mapConfigToForm(config: TeacherExamConfigDto): ExamFormState {
  return {
    passMarkPercent: String(config.passMarkPercent),
    maxAttempts: config.maxAttempts !== null ? String(config.maxAttempts) : "",
    timeLimitMinutes:
      config.timeLimitMinutes !== null ? String(config.timeLimitMinutes) : "",
    maxFocusLosses: String(config.maxFocusLosses),
    questions: config.questions.map((q) => {
      const correctIndex = q.answers.findIndex((a) => a.isCorrect);
      return {
        id: q.id,
        text: q.text,
        correct: correctIndex >= 0 ? correctIndex : 0,
        answers: q.answers.map((a) => ({
          id: a.id,
          text: a.text,
        })),
      };
    }),
  };
}

export default function ExamEditor() {
  const { id } = useParams();
  const coursePath = `/teach/courses/${id}`;

  const {
    data: config,
    isLoading,
    isError,
    error,
    refetch,
  } = useTeacherExamConfig(id);

  const upsertMutation = useUpsertTeacherExam(id ?? "");

  const [initializedForId, setInitializedForId] = useState<string | null>(null);
  const [baseline, setBaseline] = useState<ExamFormState | null>(null);

  const [passMarkPercent, setPassMarkPercent] = useState("70");
  const [maxAttempts, setMaxAttempts] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState("");
  const [maxFocusLosses, setMaxFocusLosses] = useState("3");
  const [questions, setQuestions] = useState<EditorQuestion[]>([]);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (config && initializedForId !== config.courseId) {
      const initial = mapConfigToForm(config);
      setBaseline(initial);
      setPassMarkPercent(initial.passMarkPercent);
      setMaxAttempts(initial.maxAttempts);
      setTimeLimitMinutes(initial.timeLimitMinutes);
      setMaxFocusLosses(initial.maxFocusLosses);
      setQuestions(initial.questions);
      setInitializedForId(config.courseId);
    }
  }, [config, initializedForId]);

  const dirty = useMemo(() => {
    if (!baseline) return false;
    return (
      passMarkPercent !== baseline.passMarkPercent ||
      maxAttempts !== baseline.maxAttempts ||
      timeLimitMinutes !== baseline.timeLimitMinutes ||
      maxFocusLosses !== baseline.maxFocusLosses ||
      JSON.stringify(questions) !== JSON.stringify(baseline.questions)
    );
  }, [
    baseline,
    passMarkPercent,
    maxAttempts,
    timeLimitMinutes,
    maxFocusLosses,
    questions,
  ]);

  const guard = useNavigationGuard(dirty);

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6" aria-busy="true">
        <div className="h-12 w-72 rounded-lg bg-surface-muted" />
        <div className="grid gap-5 sm:grid-cols-4">
          <div className="h-20 rounded-lg bg-surface-muted" />
          <div className="h-20 rounded-lg bg-surface-muted" />
          <div className="h-20 rounded-lg bg-surface-muted" />
          <div className="h-20 rounded-lg bg-surface-muted" />
        </div>
        <div className="h-64 rounded-lg bg-surface-muted" />
      </div>
    );
  }

  if (isError) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status === 404 || status === 403) {
      return <CourseNotFound backTo="/teach/courses" backLabel="My courses" />;
    }

    return (
      <div className="card">
        <EmptyState
          icon={AlertCircle}
          title="Could not load exam"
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

  if (!config || !id) {
    return <CourseNotFound backTo="/teach/courses" backLabel="My courses" />;
  }

  const readOnly = config.courseStatus === "Suspended";
  const isPublished = config.courseStatus === "Published";

  const complete = questions.every(
    (q) =>
      q.text.trim().length > 0 &&
      q.answers.length >= 2 &&
      q.answers.length <= 6 &&
      q.answers.every((a) => a.text.trim().length > 0) &&
      q.correct >= 0 &&
      q.correct < q.answers.length,
  );

  const canSave =
    !readOnly && (!isPublished || questions.length > 0) && complete;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!id || !canSave || !config) return;

    const existingQuestionIds = new Set(config.questions.map((q) => q.id));
    const existingAnswerIds = new Set(
      config.questions.flatMap((q) => q.answers.map((a) => a.id)),
    );

    const parsedPassMark = Number(passMarkPercent);
    const parsedTimeLimit = timeLimitMinutes.trim()
      ? Number(timeLimitMinutes)
      : null;
    const parsedMaxAttempts = maxAttempts.trim() ? Number(maxAttempts) : null;
    const parsedFocusLosses = maxFocusLosses.trim()
      ? Number(maxFocusLosses)
      : 0;

    const updated = await upsertMutation.mutateAsync({
      passMarkPercent: parsedPassMark,
      timeLimitMinutes: parsedTimeLimit,
      maxAttempts: parsedMaxAttempts,
      maxFocusLosses: parsedFocusLosses,
      questions: questions.map((q) => ({
        id: existingQuestionIds.has(q.id) ? q.id : null,
        text: q.text.trim(),
        answers: q.answers.map((a, idx) => ({
          id: existingAnswerIds.has(a.id) ? a.id : null,
          text: a.text.trim(),
          isCorrect: idx === q.correct,
        })),
      })),
    });

    const nextBaseline = mapConfigToForm(updated);
    setBaseline(nextBaseline);
    setPassMarkPercent(nextBaseline.passMarkPercent);
    setMaxAttempts(nextBaseline.maxAttempts);
    setTimeLimitMinutes(nextBaseline.timeLimitMinutes);
    setMaxFocusLosses(nextBaseline.maxFocusLosses);
    setQuestions(nextBaseline.questions);
    setSavedNotice(true);
  }

  return (
    <>
      <form onSubmit={handleSubmit}>
        <PageHeader
          title={`Edit exam: ${config.courseTitle}`}
          description="Single choice questions: 2-6 answers each, exactly one correct."
          actions={
            <Link to={coursePath} className="btn btn-secondary">
              Back to course
            </Link>
          }
        />

        {readOnly && (
          <p role="alert" className="alert alert-danger mb-6">
            This course is suspended. Exam settings and questions cannot be
            modified.
          </p>
        )}

        {upsertMutation.error && (
          <p role="alert" className="alert alert-danger mb-6">
            {getApiErrorMessage(upsertMutation.error)}
          </p>
        )}

        {savedNotice && !dirty && (
          <p role="status" className="alert alert-success mb-6">
            Exam saved.
          </p>
        )}

        <fieldset disabled={readOnly || upsertMutation.isPending}>
          <section className="grid gap-5 pb-8 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Pass mark (%)" hint="Between 0 and 100.">
              {(control) => (
                <input
                  {...control}
                  type="number"
                  className="input"
                  value={passMarkPercent}
                  onChange={(e) => {
                    setPassMarkPercent(e.target.value);
                    setSavedNotice(false);
                  }}
                  min={1}
                  max={100}
                  required
                />
              )}
            </Field>
            <Field label="Max attempts" hint="Leave empty for unlimited.">
              {(control) => (
                <input
                  {...control}
                  type="number"
                  className="input"
                  placeholder="Unlimited"
                  value={maxAttempts}
                  onChange={(e) => {
                    setMaxAttempts(e.target.value);
                    setSavedNotice(false);
                  }}
                  min={1}
                  max={50}
                />
              )}
            </Field>
            <Field label="Time limit (minutes)" hint="Optional (1-300).">
              {(control) => (
                <input
                  {...control}
                  type="number"
                  className="input"
                  placeholder="No limit"
                  value={timeLimitMinutes}
                  onChange={(e) => {
                    setTimeLimitMinutes(e.target.value);
                    setSavedNotice(false);
                  }}
                  min={1}
                  max={300}
                />
              )}
            </Field>
            <Field label="Max focus losses" hint="0 disables tab-switch limit.">
              {(control) => (
                <input
                  {...control}
                  type="number"
                  className="input"
                  value={maxFocusLosses}
                  onChange={(e) => {
                    setMaxFocusLosses(e.target.value);
                    setSavedNotice(false);
                  }}
                  min={0}
                  max={20}
                  required
                />
              )}
            </Field>
          </section>

          {questions.length === 0 ? (
            <p className="alert alert-warning">
              The exam needs at least one question before the course can be
              published.
            </p>
          ) : (
            <ol className="divide-y divide-line border-y border-line">
              {questions.map((question, index) => (
                <QuestionEditor
                  key={question.id}
                  question={question}
                  index={index}
                  onChange={(next) => {
                    setQuestions(
                      questions.map((q) => (q.id === next.id ? next : q)),
                    );
                    setSavedNotice(false);
                  }}
                  onDelete={() => {
                    setQuestions(questions.filter((q) => q.id !== question.id));
                    setSavedNotice(false);
                  }}
                />
              ))}
            </ol>
          )}

          {!readOnly && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setQuestions([...questions, newQuestion()]);
                  setSavedNotice(false);
                }}
              >
                <Plus size={16} /> Add question
              </button>
              <div className="flex items-center gap-3">
                {dirty && (
                  <span className="text-sm text-red-500">Unsaved changes</span>
                )}
                {!complete && questions.length > 0 && (
                  <span className="text-sm text-muted">
                    Fill in every question and answer to save.
                  </span>
                )}
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!canSave || upsertMutation.isPending}
                >
                  {upsertMutation.isPending ? "Saving..." : "Save exam"}
                </button>
              </div>
            </div>
          )}
        </fieldset>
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
          You have changes in this exam that are not saved. If you leave now,
          they will be lost.
        </p>
      </ConfirmDialog>
    </>
  );
}
