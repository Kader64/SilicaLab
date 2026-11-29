import { isAxiosError } from "axios";
import { AlertCircle, CheckCircle2, Download, XCircle } from "lucide-react";
import { useState } from "react";
import { getApiErrorMessage } from "../../api/client";
import { formatDate } from "../../lib/format";
import { useDownloadCertificatePdf } from "../../queries/certificates.query";
import type { CertificateVerificationDto } from "../../types/certificates";
import DescriptionList from "../ui/DescriptionList";

type Props = {
  code: string;
  certificate?: CertificateVerificationDto;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
};

export default function VerifyResult({
  code,
  certificate,
  isLoading,
  isError,
  error,
}: Props) {
  const downloadMutation = useDownloadCertificatePdf();
  const [downloading, setDownloading] = useState(false);

  async function handleDownload(certCode: string) {
    setDownloading(true);
    try {
      await downloadMutation.mutateAsync(certCode);
    } finally {
      setDownloading(false);
    }
  }

  if (isLoading) {
    return (
      <div
        className="card-feature mt-8 animate-pulse space-y-4 p-6"
        aria-busy="true"
        aria-label="Verifying certificate"
      >
        <div className="h-6 w-48 rounded bg-surface-muted" />
        <div className="h-4 w-3/4 rounded bg-surface-muted" />
        <div className="mt-4 space-y-3">
          <div className="h-10 rounded bg-surface-muted" />
          <div className="h-10 rounded bg-surface-muted" />
          <div className="h-10 rounded bg-surface-muted" />
        </div>
      </div>
    );
  }

  if (isError) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    const isNotFoundOrInvalid = status === 404 || status === 400;

    return (
      <div className="card-feature mt-8 p-6">
        <div className="flex items-start gap-3">
          {isNotFoundOrInvalid ? (
            <XCircle size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-danger" />
          ) : (
            <AlertCircle size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-warning" />
          )}
          <div>
            <h2 className="text-lg font-bold text-ink">
              {isNotFoundOrInvalid ? "Certificate not found" : "Verification failed"}
            </h2>
            <p className="mt-1 text-sm text-body">
              {isNotFoundOrInvalid
                ? `No valid certificate matches code "${code.trim().toUpperCase()}". Check for typos and try again.`
                : getApiErrorMessage(error, "Could not verify certificate.")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!certificate) return null;

  return (
    <div className="card-feature mt-8 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {certificate.isValid ? (
            <CheckCircle2
              size={26}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-success"
            />
          ) : (
            <XCircle
              size={26}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-danger"
            />
          )}
          <div>
            <p
              className={
                certificate.isValid
                  ? "eyebrow text-success"
                  : "eyebrow text-danger-dark"
              }
            >
              {certificate.isValid ? "Valid certificate" : "Revoked certificate"}
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-ink">
              {certificate.courseTitle}
            </h2>
          </div>
        </div>

        <span className="rounded-lg bg-page px-3 py-1.5 font-mono text-sm font-bold text-ink">
          {certificate.code}
        </span>
      </div>

      {certificate.isRevoked && (
        <div className="mt-5 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger-dark">
          <p className="font-semibold">
            This certificate was revoked
            {certificate.revokedAt ? ` on ${formatDate(certificate.revokedAt)}` : ""}.
          </p>
          {certificate.revocationReason && (
            <p className="mt-1">{certificate.revocationReason}</p>
          )}
        </div>
      )}

      <DescriptionList
        className="mt-5"
        items={[
          { label: "Recipient", value: certificate.studentName },
          { label: "Course", value: certificate.courseTitle },
          { label: "Instructor", value: certificate.teacherName },
          { label: "Score", value: `${Math.round(certificate.scorePercent)}%` },
          { label: "Issued", value: formatDate(certificate.issuedAt) },
        ]}
      />

      {certificate.isValid && (
        <div className="mt-6">
          <button
            type="button"
            disabled={downloading}
            className="btn btn-secondary"
            onClick={() => handleDownload(certificate.code)}
          >
            <Download size={16} />
            {downloading ? "Downloading..." : "Download PDF"}
          </button>
        </div>
      )}
    </div>
  );
}