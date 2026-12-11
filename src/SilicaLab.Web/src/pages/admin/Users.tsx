import { Ban, CheckCircle2, Users as UsersIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { getApiErrorMessage } from "../../api/client";
import RoleDialog from "../../components/admin/RoleDialog";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import DataTable, { type Column } from "../../components/ui/DataTable";
import EmptyState from "../../components/ui/EmptyState";
import FilterSelect from "../../components/ui/FilterSelect";
import PageHeader from "../../components/ui/PageHeader";
import SearchInput from "../../components/ui/SearchInput";
import StatusBadge from "../../components/ui/StatusBadge";
import {
  useAdminUsers,
  useChangeUserRole,
  useSetUserActive,
} from "../../queries/admin.query";
import type { AdminUserDto } from "../../types/admin";
import type { UserRole } from "../../types/auth";

const roleOptions = [
  { value: "all", label: "All roles" },
  { value: "Student", label: "Student" },
  { value: "Teacher", label: "Teacher" },
  { value: "Admin", label: "Admin" },
];

export default function Users() {
  const { data: items = [], isLoading, isError, error } = useAdminUsers();
  const changeRoleMutation = useChangeUserRole();
  const setActiveMutation = useSetUserActive();

  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [roleTarget, setRoleTarget] = useState<AdminUserDto | null>(null);
  const [disableTarget, setDisableTarget] = useState<AdminUserDto | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (u) =>
        (role === "all" || u.role === role) &&
        (!q ||
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)),
    );
  }, [items, query, role]);

  const isMutating =
    changeRoleMutation.isPending || setActiveMutation.isPending;
  const mutationError = changeRoleMutation.error ?? setActiveMutation.error;

  const columns: Column<AdminUserDto>[] = [
    {
      header: "User",
      cell: (u) => (
        <>
          <p className="font-semibold text-ink">{u.fullName}</p>
          <p className="text-xs text-muted">{u.email}</p>
        </>
      ),
    },
    { header: "Role", cell: (u) => u.role },
    {
      header: "Status",
      cell: (u) => <StatusBadge status={u.isActive ? "Active" : "Disabled"} />,
    },
    { header: "Courses", cell: (u) => u.coursesCount },
    { header: "Certificates", cell: (u) => u.certificatesCount },
    {
      header: "Actions",
      hideHeader: true,
      className: "text-right",
      cell: (u) =>
        u.role === "Admin" ? null : (
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={isMutating}
              onClick={() => setRoleTarget(u)}
            >
              Change role
            </button>
            {u.isActive ? (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm w-28"
                disabled={isMutating}
                onClick={() => setDisableTarget(u)}
              >
                <Ban size={14} /> Disable
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-outline-success btn-sm w-28"
                disabled={isMutating}
                onClick={() =>
                  setActiveMutation.mutate({ id: u.id, isActive: true })
                }
              >
                <CheckCircle2 size={14} /> Enable
              </button>
            )}
          </div>
        ),
    },
  ];

  return (
    <>
      <PageHeader title="Users" description="Manage roles and access." />

      {mutationError && (
        <p role="alert" className="alert alert-danger mb-6">
          {getApiErrorMessage(mutationError)}
        </p>
      )}

      <div className="toolbar">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search by name or email..."
        />
        <FilterSelect
          label="Role"
          value={role}
          onChange={setRole}
          options={roleOptions}
        />
      </div>

      {isLoading ? (
        <div className="h-64 animate-pulse rounded-lg bg-surface-muted" />
      ) : isError ? (
        <p role="alert" className="alert alert-danger">
          {getApiErrorMessage(error, "Failed to load users.")}
        </p>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(u) => u.id}
          empty={
            <EmptyState
              icon={UsersIcon}
              title="No users found"
              description="Try a different search or role."
            />
          }
        />
      )}

      <RoleDialog
        user={roleTarget}
        onClose={() => setRoleTarget(null)}
        onConfirm={(newRole: UserRole) => {
          if (roleTarget) {
            changeRoleMutation.mutate({ id: roleTarget.id, role: newRole });
          }
          setRoleTarget(null);
        }}
      />

      <ConfirmDialog
        open={disableTarget !== null}
        title="Disable this account?"
        tone="danger"
        confirmLabel="Disable account"
        onCancel={() => setDisableTarget(null)}
        onConfirm={() => {
          if (disableTarget) {
            setActiveMutation.mutate({ id: disableTarget.id, isActive: false });
          }
          setDisableTarget(null);
        }}
      >
        <p>
          <strong className="text-ink">{disableTarget?.fullName}</strong> will
          not be able to log in until the account is enabled again.
        </p>
      </ConfirmDialog>
    </>
  );
}
