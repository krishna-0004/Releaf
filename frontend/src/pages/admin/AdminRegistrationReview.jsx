// src/pages/admin/AdminRegistrationReview.jsx

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserRound,
  X,
  XCircle,
} from "lucide-react";

import {
  getAdminRegistration,
  getAdminDocumentAccessUrl,
  extractAdminRegistrationDocument,
  reviewRegistration,
} from "../../services/admin.service.js";

import {
  buildRegistrationVerification,
  getRoleLabel,
} from "../../utils/registrationVerification.js";

import RegistrationStatusBadge from "../../components/admin/RegistrationStatusBadge.jsx";
import VerificationSummary from "../../components/admin/VerificationSummary.jsx";

function formatDate(value, includeTime = false) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(
    "en-IN",
    includeTime
      ? {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }
      : {
          day: "2-digit",
          month: "short",
          year: "numeric",
        },
  ).format(date);
}

function formatBytes(bytes) {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
    return "—";
  }

  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "—";
  }

  if (typeof value === "object") {
    if ("value" in value) {
      return `${value.value ?? "—"}${value.unit ? ` ${value.unit}` : ""}`;
    }

    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }

  return String(value);
}

function formatDocumentType(type) {
  const labels = {
    cto: "Consent to Operate",
    gst_certificate: "GST Certificate",
  };

  return labels[type] || type || "Registration document";
}

function getProfileRows(registration) {
  const role = registration?.role;
  const profile = registration?.profile || {};

  if (role === "industry") {
    return [
      ["Industry ID", profile.industryId],
      ["Sector", profile.sector],
      ["Pollution category", profile.pollutionCategory],
      ["CTO consent number", profile.cto?.consentNumber],
      ["Issuing SPCB", profile.cto?.issuingSpcb],
      ["Issuing state", profile.cto?.issuingState],
      ["Valid from", profile.cto?.validFrom],
      ["Valid until", profile.cto?.validUntil],
    ];
  }

  if (role === "recycler") {
    return [
      ["Recovery technologies", profile.recoveryTechnologies],
      ["Processing capacity", profile.processingCapacity],
      ["CTO consent number", profile.cto?.consentNumber],
      ["Issuing SPCB", profile.cto?.issuingSpcb],
      ["Issuing state", profile.cto?.issuingState],
      ["Valid from", profile.cto?.validFrom],
      ["Valid until", profile.cto?.validUntil],
      ["Authorized activity", profile.cto?.authorizedActivityDescription],
    ];
  }

  if (role === "buyer") {
    return [
      ["Products wanted", profile.productsWanted],
      ["GSTIN", profile.gst?.gstin],
      ["Legal business name", profile.gst?.legalBusinessName],
      ["Registration status", profile.gst?.registrationStatus],
    ];
  }

  return [];
}

function Section({ icon, title, description, children }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.04)] transition-shadow duration-300 hover:shadow-[0_12px_35px_rgba(15,23,42,0.06)]">
      <div className="flex items-start gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
          {icon}
        </span>

        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-950">{title}</h2>

          {description && (
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {description}
            </p>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function DetailItem({ label, value, icon }) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/30">
      <div className="flex items-center gap-2">
        {icon && (
          <span className="text-slate-400 transition-colors group-hover:text-emerald-600">
            {icon}
          </span>
        )}

        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
          {label}
        </p>
      </div>

      <p className="mt-2 whitespace-pre-wrap break-word text-sm font-semibold leading-6 text-slate-800">
        {formatValue(value)}
      </p>
    </div>
  );
}

function LoadingPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 px-4">
      <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-[0_10px_35px_rgba(15,23,42,0.06)]">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        </span>

        <div>
          <p className="text-sm font-bold text-slate-900">
            Loading registration
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Preparing the review workspace...
          </p>
        </div>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-red-200 bg-white p-6 shadow-[0_10px_35px_rgba(15,23,42,0.05)]">
        <div className="flex gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <XCircle className="h-5 w-5" aria-hidden="true" />
          </span>

          <div className="min-w-0">
            <h1 className="font-bold text-red-900">
              Unable to load registration
            </h1>

            <p className="mt-1 text-sm leading-6 text-red-800">{message}</p>

            <button
              type="button"
              onClick={onRetry}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DecisionCard({
  registration,
  verification,
  onApprove,
  onReject,
  busy,
}) {
  const canDecide = registration?.status === "pending";
  const hasFailures = verification?.summary?.failed > 0;
  const needsReview = verification?.summary?.review > 0;

  return (
    <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_10px_35px_rgba(15,23,42,0.06)]">
        <div className="border-b border-slate-100 bg-liniar-to-br from-slate-950 to-slate-800 px-5 py-5 text-white">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
            Final decision
          </p>

          <h2 className="mt-2 text-xl font-bold">Review application</h2>

          <p className="mt-2 text-sm leading-6 text-slate-300">
            Verification signals support your decision. The administrator
            remains responsible for the final approval.
          </p>
        </div>

        <div className="p-5">
          {verification && (
            <div
              className={`rounded-2xl border p-4 ${
                hasFailures
                  ? "border-red-200 bg-red-50"
                  : needsReview
                    ? "border-amber-200 bg-amber-50"
                    : "border-emerald-200 bg-emerald-50"
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    hasFailures
                      ? "bg-red-100 text-red-600"
                      : needsReview
                        ? "bg-amber-100 text-amber-600"
                        : "bg-emerald-100 text-emerald-600"
                  }`}
                >
                  {hasFailures ? (
                    <XCircle className="h-4 w-4" />
                  ) : needsReview ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                </span>

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {hasFailures
                      ? "Attention required"
                      : needsReview
                        ? "Manual review recommended"
                        : "Checks are consistent"}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    {verification.summary.passed} of{" "}
                    {verification.summary.total} configured checks passed.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={onApprove}
              disabled={busy || !canDecide}
              className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check
                  className="h-4 w-4 transition-transform group-hover:scale-110"
                  aria-hidden="true"
                />
              )}
              Approve registration
            </button>

            <button
              type="button"
              onClick={onReject}
              disabled={busy || !canDecide}
              className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-bold text-red-600 transition-all duration-200 hover:-translate-y-0.5 hover:border-red-300 hover:bg-red-50 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              <X
                className="h-4 w-4 transition-transform group-hover:scale-110"
                aria-hidden="true"
              />
              Reject registration
            </button>
          </div>

          {!canDecide && (
            <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2.5 text-center">
              <p className="text-xs font-medium text-slate-500">
                This registration is no longer pending.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          </span>

          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Admin review guidance
            </h3>

            <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-500">
              <li>Confirm applicant identity and contact information.</li>
              <li>
                Compare role-specific details with the submitted document.
              </li>
              <li>Investigate every failed or review check.</li>
              <li>Open the original document before approving.</li>
              <li>Use AI extraction as supporting information only.</li>
              <li>Give a specific reason when rejecting.</li>
            </ul>
          </div>
        </div>
      </section>
    </aside>
  );
}

function ApprovalModal({ registration, onCancel, onConfirm, busy }) {
  return (
    <Modal title="Approve registration?" onClose={onCancel}>
      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
            <CheckCircle2 className="h-5 w-5" />
          </span>

          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              {registration.company?.name || "This applicant"}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Registration will become active.
            </p>
          </div>
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-slate-600">
        Their account will become active and they will be able to access ReLeaf.
      </p>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Approve
        </button>
      </div>
    </Modal>
  );
}

function RejectModal({
  registration,
  reason,
  setReason,
  onCancel,
  onConfirm,
  busy,
}) {
  const length = reason.trim().length;
  const valid = length >= 10 && length <= 1000;

  return (
    <Modal title="Reject registration" onClose={onCancel}>
      <div className="rounded-2xl border border-red-100 bg-red-50/70 p-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-red-500">
          Applicant
        </p>

        <p className="mt-1 text-sm font-bold text-slate-900">
          {registration.company?.name || "Applicant"}
        </p>
      </div>

      <div className="mt-5">
        <label
          htmlFor="rejection-reason"
          className="text-sm font-semibold text-slate-800"
        >
          Reason for rejection <span className="text-red-500">*</span>
        </label>

        <textarea
          id="rejection-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value.slice(0, 1000))}
          rows={6}
          placeholder="Please provide a clear reason for rejection..."
          className="mt-2 w-full resize-y rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-red-400 focus:ring-4 focus:ring-red-100"
        />

        <div className="mt-2 flex justify-between text-xs">
          <span
            className={
              length > 0 && length < 10
                ? "font-medium text-red-600"
                : "text-slate-400"
            }
          >
            Minimum 10 characters
          </span>

          <span
            className={
              length > 1000 ? "font-medium text-red-600" : "text-slate-400"
            }
          >
            {length} / 1000
          </span>
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onConfirm}
          disabled={busy || !valid}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Reject registration
        </button>
      </div>
    </Modal>
  );
}

function Modal({ title, children, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_25px_80px_rgba(15,23,42,0.2)]">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-950">{title}</h2>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            aria-label="Close"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

function Meta({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </p>

      <p className="mt-1 truncate text-xs font-semibold text-slate-700">
        {value || "—"}
      </p>
    </div>
  );
}

export default function AdminRegistrationReview() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [registration, setRegistration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [extractionBusy, setExtractionBusy] = useState(false);
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [documentBusy, setDocumentBusy] = useState(false);
  const [modal, setModal] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const loadRegistration = useCallback(async () => {
    if (!userId) {
      setError("Registration ID is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await getAdminRegistration(userId);

      setRegistration(result);
    } catch (loadError) {
      setError(loadError.message || "Unable to load registration details.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadRegistration();
  }, [loadRegistration]);

  const verification = useMemo(
    () =>
      registration
        ? buildRegistrationVerification({
            registration,
          })
        : null,
    [registration],
  );

  const document = registration?.document || null;

  const documentType =
    document?.type ||
    (registration?.role === "buyer" ? "gst_certificate" : "cto");

  async function handleRunExtraction() {
    if (!document?.id) return;

    try {
      setExtractionBusy(true);
      setError("");

      await extractAdminRegistrationDocument({
        documentId: document.id,
        documentType,
      });

      const refreshed = await getAdminRegistration(userId);

      setRegistration(refreshed);
    } catch (extractError) {
      setError(
        extractError.message || "Unable to analyze the registration document.",
      );
    } finally {
      setExtractionBusy(false);
    }
  }

  async function handleOpenDocument() {
    if (!document?.id) return;

    try {
      setDocumentBusy(true);
      setError("");

      const result = await getAdminDocumentAccessUrl(document.id);

      const url =
        result?.url || result?.accessUrl || result?.signedUrl || result;

      if (typeof url !== "string") {
        throw new Error("The backend did not return a valid document URL.");
      }

      window.open(url, "_blank", "noopener,noreferrer");
    } catch (openError) {
      setError(
        openError.message || "Unable to open the registration document.",
      );
    } finally {
      setDocumentBusy(false);
    }
  }

  async function handleApprove() {
    try {
      setDecisionBusy(true);

      await reviewRegistration({
        userId,
        decision: "approve",
      });

      navigate("/admin/registrations", {
        replace: true,
      });
    } catch (reviewError) {
      setError(reviewError.message || "Unable to approve this registration.");
      setDecisionBusy(false);
      setModal(null);
    }
  }

  async function handleReject() {
    const reason = rejectionReason.trim();

    if (reason.length < 10 || reason.length > 1000) {
      return;
    }

    try {
      setDecisionBusy(true);

      await reviewRegistration({
        userId,
        decision: "reject",
        rejectionReason: reason,
      });

      navigate("/admin/registrations", {
        replace: true,
      });
    } catch (reviewError) {
      setError(reviewError.message || "Unable to reject this registration.");
      setDecisionBusy(false);
    }
  }

  if (loading) {
    return <LoadingPage />;
  }

  if (!registration) {
    return (
      <ErrorState
        message={error || "Registration could not be found."}
        onRetry={loadRegistration}
      />
    );
  }

  const roleLabel = getRoleLabel(registration.role);
  const profileRows = getProfileRows(registration);
  const extraction = registration.document?.extraction;
  const extractionCompleted = extraction?.status === "completed";

  const address = [
    registration.address?.line1,
    registration.address?.line2,
    registration.address?.city,
    registration.address?.district,
    registration.address?.state,
    registration.address?.pincode,
    registration.address?.country,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <div className="min-h-screen bg-[#f6f8f7]">
        <div className="mx-auto w-full max-w-375 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/admin/registrations"
              className="group inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-slate-950"
            >
              <ArrowLeft
                className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              Registration queue
            </Link>

            <RegistrationStatusBadge status={registration.status} />
          </div>

          <header className="mb-7">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700 ring-1 ring-inset ring-emerald-100">
                    Registration review
                  </span>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {roleLabel}
                  </span>
                </div>

                <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                  {registration.company?.name || "Unnamed applicant"}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span>
                    Registration ID{" "}
                    <span className="font-mono font-medium text-slate-700">
                      {registration.id}
                    </span>
                  </span>

                  <span className="hidden text-slate-300 sm:inline">•</span>

                  <span>
                    Submitted {formatDate(registration.createdAt, true)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={loadRegistration}
                disabled={loading || extractionBusy}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 hover:shadow disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                Refresh
              </button>
            </div>
          </header>

          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <p>{error}</p>
            </div>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
            <main className="min-w-0 space-y-6">
              <Section
                icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
                title="Applicant information"
                description="Identity, company, contact and location information submitted with the registration."
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <DetailItem
                    label="Company name"
                    value={registration.company?.name}
                    icon={<Building2 className="h-3.5 w-3.5" />}
                  />

                  <DetailItem
                    label="Legal name"
                    value={registration.company?.legalName}
                  />

                  <DetailItem
                    label="Contact person"
                    value={registration.contact?.personName}
                    icon={<UserRound className="h-3.5 w-3.5" />}
                  />

                  <DetailItem
                    label="Email"
                    value={registration.contact?.email}
                    icon={<Mail className="h-3.5 w-3.5" />}
                  />

                  <DetailItem
                    label="Phone"
                    value={registration.contact?.phone}
                    icon={<Phone className="h-3.5 w-3.5" />}
                  />

                  <DetailItem label="Registration ID" value={registration.id} />

                  <div className="sm:col-span-2">
                    <DetailItem
                      label="Address"
                      value={address}
                      icon={<MapPin className="h-3.5 w-3.5" />}
                    />
                  </div>
                </div>
              </Section>

              <Section
                icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
                title={`${roleLabel} profile`}
                description={`Role-specific information submitted by the ${roleLabel.toLowerCase()} applicant.`}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  {profileRows.map(([label, value]) => (
                    <DetailItem key={label} label={label} value={value} />
                  ))}
                </div>
              </Section>

              <Section
                icon={<FileText className="h-5 w-5" aria-hidden="true" />}
                title="Registration document"
                description="Open the original authenticated document and compare it with the extracted evidence."
              >
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {document?.storage?.originalFilename ||
                            "Registration document"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatDocumentType(documentType)}
                          {" • "}
                          {document?.storage?.mimeType || "application/pdf"}
                          {" • "}
                          {formatBytes(document?.storage?.sizeBytes)}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Uploaded {formatDate(document?.createdAt, true)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleOpenDocument}
                        disabled={documentBusy || !document?.id}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {documentBusy ? (
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <ExternalLink
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        )}
                        Open document
                      </button>

                      <button
                        type="button"
                        onClick={handleRunExtraction}
                        disabled={extractionBusy || !document?.id}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
                      >
                        {extractionBusy ? (
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                        )}

                        {extractionBusy
                          ? "Analyzing..."
                          : extractionCompleted
                            ? "Run again"
                            : "Analyze document"}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      Document verification:{" "}
                      {document?.verification?.status || "pending"}
                    </span>

                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      Extraction: {extraction?.status || "not_started"}
                    </span>
                  </div>
                </div>
              </Section>

              <VerificationSummary
                verification={verification}
                onOpenDocument={handleOpenDocument}
              />

              {extractionCompleted && (
                <Section
                  icon={
                    <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                  }
                  title="AI extracted information"
                  description="Supporting evidence extracted from the document. These values are not authoritative verification."
                >
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      </span>

                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          AI extraction completed
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          Review the verification checklist first. The raw
                          extraction below is supporting evidence only.
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-emerald-100 bg-emerald-100 sm:grid-cols-2">
                      {Object.entries(extraction.fields || {}).map(
                        ([key, value]) => (
                          <div key={key} className="bg-white p-4">
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                              {key.replaceAll("_", " ")}
                            </p>

                            <p className="mt-2 whitespace-pre-wrap break-word text-sm font-semibold leading-6 text-slate-800">
                              {formatValue(value)}
                            </p>
                          </div>
                        ),
                      )}
                    </div>

                    <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
                      <Meta label="Model" value={extraction.model} />
                      <Meta label="Pages" value={extraction.pageCount} />
                      <Meta
                        label="Extracted"
                        value={formatDate(extraction.extractedAt, true)}
                      />
                    </div>
                  </div>
                </Section>
              )}
            </main>

            <DecisionCard
              registration={registration}
              verification={verification}
              onApprove={() => setModal("approve")}
              onReject={() => {
                setRejectionReason("");
                setModal("reject");
              }}
              busy={decisionBusy}
            />
          </div>
        </div>
      </div>

      {modal === "approve" && (
        <ApprovalModal
          registration={registration}
          onCancel={() => setModal(null)}
          onConfirm={handleApprove}
          busy={decisionBusy}
        />
      )}

      {modal === "reject" && (
        <RejectModal
          registration={registration}
          reason={rejectionReason}
          setReason={setRejectionReason}
          onCancel={() => setModal(null)}
          onConfirm={handleReject}
          busy={decisionBusy}
        />
      )}
    </>
  );
}
