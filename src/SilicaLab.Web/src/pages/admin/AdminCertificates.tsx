import { Award, Ban, CheckCircle2 } from "lucide-react";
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
import { formatDate } from "../../lib/format";
import {
  useAdminCertificates,
  useRestoreCertificate,
  useRevokeCertificate,
} from "../../queries/admin.query";
import type { AdminCertificateDto } from "../../types/admin";

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "Valid", label: "Valid" },
  { value: "Revoked", label: "Revoked" },
];

export default function AdminCertificates() {
  const {
    data: items = [],
    isLoading,
    isError,
    error,
  } = useAdminCertificates();
  const revokeMutation = useRevokeCertificate();
  const restoreMutation = useRestoreCertificate();

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [target, setTarget] = useState<AdminCertificateDto | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((c) => {
      const currentStatus = c.isRevoked ? "Revoked" : "Valid";
      return (
        (status === "all" || currentStatus === status) &&
        (!q ||
          [c.code, c.studentName, c.courseTitle].some((text) =>
            text.toLowerCase().includes(q),
          ))
      );
    });
  }, [items, query, status]);

  const isMutating = revokeMutation.isPending || restoreMutation.isPending;
  const mutationError = revokeMutation.error ?? restoreMutation.error;

  const columns: Column<AdminCertificateDto>[] = [
    {
      header: "Code",
      cell: (c) => <span className="font-mono text-sm">{c.code}</span>,
    },
    { header: "Student", cell: (c) => c.studentName },
    { header: "Course", cell: (c) => c.courseTitle },
    { header: "Issued", cell: (c) => formatDate(c.issuedAt) },
    {
      header: "Status",
      cell: (c) => <StatusBadge status={c.isRevoked ? "Revoked" : "Valid"} />,
    },
    {
      header: "Actions",
      hideHeader: true,
      className: "text-right",
      cell: (c) => (
        <div className="flex justify-end gap-2">
          <Link to={`/verify/${c.code}`} className="btn btn-secondary btn-sm">
            View
          </Link>
          {c.isRevoked ? (
            <button
              type="button"
              className="btn btn-outline-success btn-sm w-28"
              disabled={isMutating}
              onClick={() => restoreMutation.mutate(c.code)}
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
              <Ban size={14} /> Revoke
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Certificates"
        description="Search and revoke issued certificates."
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
          placeholder="Search by code, student or course..."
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
          {getApiErrorMessage(error, "Failed to load certificates.")}
        </p>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(c) => c.code}
          empty={
            <EmptyState
              icon={Award}
              title="No certificates found"
              description="Try a different search or status."
            />
          }
        />
      )}

      <ReasonDialog
        open={target !== null}
        title="Revoke this certificate?"
        description={`Verification of ${target?.code} will show it as revoked.`}
        confirmLabel="Revoke certificate"
        onClose={() => setTarget(null)}
        onConfirm={(reason) => {
          if (target) {
            revokeMutation.mutate({ code: target.code, reason });
          }
          setTarget(null);
        }}
      />
    </>
  );
}
