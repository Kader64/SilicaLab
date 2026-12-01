import { AlertCircle, Award, Download, ExternalLink } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import DescriptionList from "../../components/ui/DescriptionList";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import StatusBadge from "../../components/ui/StatusBadge";
import { formatDate } from "../../lib/format";
import {
  useDownloadCertificatePdf,
  useMyCertificates,
} from "../../queries/certificates.query";

export default function Certificates() {
  const {
    data: certificates = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useMyCertificates();

  const downloadMutation = useDownloadCertificatePdf();
  const [downloadingCode, setDownloadingCode] = useState<string | null>(null);

  async function handleDownload(code: string) {
    setDownloadingCode(code);
    try {
      await downloadMutation.mutateAsync(code);
    } finally {
      setDownloadingCode(null);
    }
  }

  if (isLoading) {
    return (
      <>
        <PageHeader
          title="Certificates"
          description="Your certificates are verifiable by anyone with the code."
        />
        <div
          className="grid animate-pulse gap-6 md:grid-cols-2"
          aria-busy="true"
        >
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-72 rounded-lg bg-surface-muted" />
          ))}
        </div>
      </>
    );
  }

  if (isError) {
    return (
      <>
        <PageHeader title="Certificates" />
        <div className="card">
          <EmptyState
            icon={AlertCircle}
            title="Could not load certificates"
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
      </>
    );
  }

  if (certificates.length === 0) {
    return (
      <>
        <PageHeader title="Certificates" />
        <div className="card">
          <EmptyState
            icon={Award}
            title="No certificates yet"
            description="Finish a course and pass its exam to earn your first certificate."
            action={
              <Link to="/my-learning" className="btn btn-primary">
                My learning
              </Link>
            }
          />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Certificates"
        description="Your certificates are verifiable by anyone with the code."
      />

      {downloadMutation.isError && (
        <p className="alert alert-danger mb-6">
          {getApiErrorMessage(
            downloadMutation.error,
            "Failed to download certificate PDF.",
          )}
        </p>
      )}

      <ul className="grid gap-6 md:grid-cols-2">
        {certificates.map((c) => {
          const status = c.isRevoked ? "Revoked" : "Active";
          const isDownloading = downloadingCode === c.code;

          return (
            <li key={c.id} className="card-feature p-6">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Award size={26} aria-hidden="true" />
                </span>
                <StatusBadge status={status} />
              </div>

              <h2 className="mt-4 wrap-break-word text-lg font-bold text-ink">
                {c.courseTitle}
              </h2>

              <DescriptionList
                className="mt-3"
                items={[
                  { label: "Issued", value: formatDate(c.issuedAt) },
                  { label: "Score", value: `${Math.round(c.scorePercent)}%` },
                  {
                    label: "Code",
                    value: <span className="font-mono">{c.code}</span>,
                  },
                ]}
              />

              {c.isRevoked && c.revocationReason && (
                <p className="alert alert-danger mt-3 wrap-break-word text-xs">
                  Revoked: {c.revocationReason}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={c.isRevoked || downloadMutation.isPending}
                  onClick={() => handleDownload(c.code)}
                >
                  <Download size={16} aria-hidden="true" />
                  {isDownloading ? "Downloading..." : "Download PDF"}
                </button>
                <Link to={`/verify/${c.code}`} className="btn btn-secondary">
                  <ExternalLink size={16} aria-hidden="true" /> Verify
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}