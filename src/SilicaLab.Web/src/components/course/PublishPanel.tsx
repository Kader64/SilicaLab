import { CheckCircle2, XCircle } from "lucide-react";
import type { CourseStatus } from "../../types/courses";
import StatusBadge from "../ui/StatusBadge";

export interface ChecklistItem {
  label: string;
  ok: boolean;
}

interface Props {
  status: CourseStatus;
  checklist: ChecklistItem[];
  suspensionReason?: string | null;
  /** Id of the <form> that Save changes submits. */
  formId: string;
  isSaving?: boolean;
  isPublishing?: boolean;
  onPublish?: () => void;
  onUnpublish?: () => void;
}

export default function PublishPanel({
  status,
  checklist,
  suspensionReason,
  formId,
  isSaving = false,
  isPublishing = false,
  onPublish,
  onUnpublish,
}: Props) {
  const canPublish = checklist.every((item) => item.ok);

  if (status === "Suspended") {
    return (
      <div className="alert alert-danger">
        <p className="font-bold">Suspended by an admin</p>
        <p className="mt-1">
          Reason: {suspensionReason ?? "not given"}. The course is read-only.
        </p>
      </div>
    );
  }

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-ink">Status</h2>
        <StatusBadge status={status} />
      </div>

      <ul className="mt-4 space-y-3">
        {checklist.map((item) => (
          <li key={item.label} className="flex items-start gap-2.5 text-sm">
            {item.ok ? (
              <CheckCircle2
                size={18}
                aria-label="Done"
                className="mt-0.5 shrink-0 text-success"
              />
            ) : (
              <XCircle
                size={18}
                aria-label="Missing"
                className="mt-0.5 shrink-0 text-danger"
              />
            )}
            <span className="text-body">{item.label}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 space-y-3">
        <button
          type="submit"
          form={formId}
          disabled={isSaving || isPublishing}
          className="btn btn-primary w-full"
        >
          {isSaving ? "Saving..." : "Save changes"}
        </button>
        {status === "Published" ? (
          <button
            type="button"
            disabled={isSaving || isPublishing}
            onClick={onUnpublish}
            className="btn btn-secondary w-full"
          >
            {isPublishing ? "Updating..." : "Unpublish course"}
          </button>
        ) : (
          <button
            type="button"
            disabled={!canPublish || isSaving || isPublishing}
            onClick={onPublish}
            className="btn btn-primary w-full"
          >
            {isPublishing ? "Publishing..." : "Publish course"}
          </button>
        )}
      </div>
    </section>
  );
}