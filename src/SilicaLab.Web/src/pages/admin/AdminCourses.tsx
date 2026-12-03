import { Ban, BookOpen, CheckCircle2, Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import DataTable, { type Column } from "../../components/ui/DataTable";
import EmptyState from "../../components/ui/EmptyState";
import FilterSelect from "../../components/ui/FilterSelect";
import PageHeader from "../../components/ui/PageHeader";
import ReasonDialog from "../../components/ui/ReasonDialog";
import SearchInput from "../../components/ui/SearchInput";
import StatusBadge from "../../components/ui/StatusBadge";
import {
  useAdminCourses,
  useRestoreCourse,
  useSuspendCourse,
} from "../../queries/admin.query";
import type { AdminCourseDto } from "../../types/admin";

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "Published", label: "Published" },
  { value: "Draft", label: "Draft" },
  { value: "Unpublished", label: "Unpublished" },
  { value: "Suspended", label: "Suspended" },
];

export default function AdminCourses() {
  const { data: items = [], isLoading, isError, error } = useAdminCourses();
  const suspendMutation = useSuspendCourse();
  const restoreMutation = useRestoreCourse();

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [target, setTarget] = useState<AdminCourseDto | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (c) =>
        (status === "all" || c.status === status) &&
        (!q ||
          c.title.toLowerCase().includes(q) ||
          c.teacher.toLowerCase().includes(q)),
    );
  }, [items, query, status]);

  const isMutating = suspendMutation.isPending || restoreMutation.isPending;
  const mutationError = suspendMutation.error ?? restoreMutation.error;

  const columns: Column<AdminCourseDto>[] = [
    {
      header: "Course",
      cell: (c) => (
        <>
          <p className="font-semibold text-ink">{c.title}</p>
          <p className="text-xs text-muted">{c.category}</p>
        </>
      ),
    },
    { header: "Teacher", cell: (c) => c.teacher },
    { header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
    { header: "Students", cell: (c) => c.studentsCount },
    {
      header: "Actions",
      hideHeader: true,
      className: "text-right",
      cell: (c) => (
        <div className="flex justify-end gap-2">
          <Link to={`/courses/${c.id}`} className="btn btn-secondary btn-sm">
            View
          </Link>
          <Link
            to={`/teach/courses/${c.id}`}
            className="btn btn-secondary btn-sm inline-flex items-center gap-1"
          >
            <Pencil size={14} aria-hidden="true" /> Edit
          </Link>
          {c.status === "Suspended" ? (
            <button
              type="button"
              className="btn btn-outline-success btn-sm w-28"
              disabled={isMutating}
              onClick={() => restoreMutation.mutate(c.id)}
            >
              <CheckCircle2 size={14} /> Restore
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm w-28"
              disabled={isMutating}
              onClick={() => setTarget(c)}
            >
              <Ban size={14} /> Suspend
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Courses"
        description="Review, edit, and moderate every course on the platform."
      />

      {mutationError && (
        <p role="alert" className="alert alert-danger mb-6">
          {getApiErrorMessage(mutationError)}
        </p>
      )}

      <div className="toolbar">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search by title or teacher..."
        />
        <FilterSelect
          label="Status"
          value={status}
          onChange={setStatus}
          options={statusOptions}
        />
      </div>

      {isLoading ? (
        <div className="h-64 animate-pulse rounded-lg bg-surface-muted" />
      ) : isError ? (
        <p role="alert" className="alert alert-danger">
          {getApiErrorMessage(error, "Failed to load courses.")}
        </p>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(c) => c.id}
          empty={
            <EmptyState
              icon={BookOpen}
              title="No courses found"
              description="Try a different search or status."
            />
          }
        />
      )}

      <ReasonDialog
        open={target !== null}
        title="Suspend this course?"
        description={`"${target?.title}" is hidden from students and its teacher is notified.`}
        confirmLabel="Suspend course"
        onClose={() => setTarget(null)}
        onConfirm={(reason) => {
          if (target) {
            suspendMutation.mutate({ id: target.id, reason });
          }
          setTarget(null);
        }}
      />
    </>
  );
}