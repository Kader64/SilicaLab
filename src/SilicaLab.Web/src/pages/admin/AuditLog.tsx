import { ScrollText } from "lucide-react";
import { useState } from "react";
import { getApiErrorMessage } from "../../api/client";
import DataTable, { type Column } from "../../components/ui/DataTable";
import EmptyState from "../../components/ui/EmptyState";
import FilterSelect from "../../components/ui/FilterSelect";
import PageHeader from "../../components/ui/PageHeader";
import SearchInput from "../../components/ui/SearchInput";
import { formatAction, formatDate } from "../../lib/format";
import { useAdminAuditLogs } from "../../queries/admin.query";
import type { AdminAuditEntryDto } from "../../types/admin";

const actionOptions = [
  { value: "all", label: "All actions" },
  { value: "UserDisabled", label: formatAction("UserDisabled") },
  { value: "UserEnabled", label: formatAction("UserEnabled") },
  { value: "UserRoleChanged", label: formatAction("UserRoleChanged") },
  { value: "CourseSuspended", label: formatAction("CourseSuspended") },
  { value: "CourseRestored", label: formatAction("CourseRestored") },
  { value: "CertificateRevoked", label: formatAction("CertificateRevoked") },
  { value: "CertificateRestored", label: formatAction("CertificateRestored") },
  { value: "CategoryCreated", label: formatAction("CategoryCreated") },
  { value: "CategoryRenamed", label: formatAction("CategoryRenamed") },
  { value: "CategoryDeleted", label: formatAction("CategoryDeleted") },
];

const periodOptions = [
  { value: "all", label: "Any time" },
  { value: "1", label: "Last 24 hours" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
];

const columns: Column<AdminAuditEntryDto>[] = [
  {
    header: "Time",
    cell: (e) => (
      <span className="whitespace-nowrap text-muted">
        {formatDate(e.createdAt)}
      </span>
    ),
  },
  { header: "Actor", cell: (e) => e.actor },
  {
    header: "Action",
    cell: (e) => (
      <span className="font-semibold text-ink">{formatAction(e.action)}</span>
    ),
  },
  { header: "Target", cell: (e) => e.target },
  {
    header: "Details",
    cell: (e) => <span className="text-muted">{e.details || "—"}</span>,
  },
];

export default function AuditLog() {
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("all");
  const [period, setPeriod] = useState("all");

  const {
    data: rows = [],
    isLoading,
    isError,
    error,
  } = useAdminAuditLogs({
    search: query.trim() || undefined,
    action: action !== "all" ? action : undefined,
    days: period !== "all" ? Number(period) : undefined,
  });

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Every admin action is recorded here."
      />

      <div className="toolbar">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search actor, target or details..."
        />
        <FilterSelect
          label="Action"
          value={action}
          onChange={setAction}
          options={actionOptions}
          className="sm:w-52"
        />
        <FilterSelect
          label="Period"
          value={period}
          onChange={setPeriod}
          options={periodOptions}
        />
      </div>

      {isLoading ? (
        <div className="h-64 animate-pulse rounded-lg bg-surface-muted" />
      ) : isError ? (
        <p role="alert" className="alert alert-danger">
          {getApiErrorMessage(error, "Failed to load audit log.")}
        </p>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(e) => e.id}
          empty={
            <EmptyState
              icon={ScrollText}
              title="No entries found"
              description="Try a different search, action or period."
            />
          }
        />
      )}
    </>
  );
}
