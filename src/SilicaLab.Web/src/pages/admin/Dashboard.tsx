import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import StatusBadge from "../../components/ui/StatusBadge";
import { formatAction, formatDate } from "../../lib/format";
import { useAdminStats } from "../../queries/admin.query";

export default function Dashboard() {
  const { data, isLoading, isError, error } = useAdminStats();

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-8" aria-busy="true">
        <div className="h-12 w-64 rounded-lg bg-surface-muted" />
        <div className="h-28 rounded-lg bg-surface-muted" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-56 rounded-lg bg-surface-muted" />
          <div className="h-56 rounded-lg bg-surface-muted" />
        </div>
        <div className="h-64 rounded-lg bg-surface-muted" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <>
        <PageHeader title="Dashboard" description="Platform overview." />
        <p role="alert" className="alert alert-danger">
          {getApiErrorMessage(error, "Failed to load dashboard statistics.")}
        </p>
      </>
    );
  }

  const stats = [
    {
      label: `Total users (${data.activeUsers.toLocaleString("en")} active)`,
      value: data.totalUsers.toLocaleString("en"),
      to: "/admin/users",
    },
    {
      label: `Courses (${data.publishedCourses.toLocaleString("en")} published)`,
      value: data.totalCourses.toLocaleString("en"),
      to: "/admin/courses",
    },
    {
      label: "Enrollments",
      value: data.totalEnrollments.toLocaleString("en"),
      to: "/admin/courses",
    },
    {
      label: "Valid certificates",
      value: data.validCertificates.toLocaleString("en"),
      to: "/admin/certificates",
    },
  ];

  return (
    <>
      <PageHeader title="Dashboard" description="Platform overview." />

      <div className="card mb-8 grid gap-px overflow-hidden bg-line sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-bold text-ink">Courses by status</h2>
          <ul className="mt-4 divide-y divide-line">
            {data.coursesByStatus.map(({ label, value }) => (
              <li
                key={label}
                className="flex items-center justify-between py-2.5"
              >
                <StatusBadge status={label} />
                <span className="font-semibold tabular-nums text-ink">
                  {value.toLocaleString("en")}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="font-bold text-ink">Users by role</h2>
          <ul className="mt-4 divide-y divide-line">
            {data.usersByRole.map(({ label, value }) => (
              <li
                key={label}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <span className="text-body">{label}</span>
                <span className="font-semibold tabular-nums text-ink">
                  {value.toLocaleString("en")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-ink">Recent activity</h2>
          <Link to="/admin/audit" className="link text-sm">
            View audit log
          </Link>
        </div>
        {data.recentActivity.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No recent admin activity.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {data.recentActivity.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-baseline justify-between gap-x-4 py-3 text-sm"
              >
                <span>
                  <span className="font-semibold text-ink">
                    {formatAction(entry.action)}
                  </span>
                  <span className="text-muted"> - {entry.target}</span>
                </span>
                <span className="text-xs text-muted">
                  {formatDate(entry.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
