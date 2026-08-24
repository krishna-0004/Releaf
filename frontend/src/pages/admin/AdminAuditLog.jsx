// src/pages/admin/AdminAuditLog.jsx
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Filter,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";

import {
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";

import { getAuditLogs } from "../../services/audit.service.js";

const ACTION_OPTIONS = [
  {
    value: "",
    label: "All actions",
  },
  {
    value: "user_registered",
    label: "User registered",
  },
  {
    value: "user_resubmitted",
    label: "User resubmitted",
  },
  {
    value: "user_approved",
    label: "User approved",
  },
  {
    value: "user_rejected",
    label: "User rejected",
  },
  {
    value: "user_suspended",
    label: "User suspended",
  },
  {
    value: "user_unsuspended",
    label: "User unsuspended",
  },
  {
    value: "restoration_site_created",
    label: "Restoration site created",
  },
  {
    value: "restoration_site_updated",
    label: "Restoration site updated",
  },
  {
    value: "restoration_site_restored",
    label: "Restoration site restored",
  },
  {
    value: "restoration_claim_submitted",
    label: "Restoration claim submitted",
  },
  {
    value: "restoration_claim_reviewed",
    label: "Restoration claim reviewed",
  },
  {
    value: "restoration_claim_approved",
    label: "Restoration claim approved",
  },
  {
    value: "restoration_claim_rejected",
    label: "Restoration claim rejected",
  },
  {
    value: "restoration_claim_needs_changes",
    label: "Restoration claim needs changes",
  },
  {
    value: "restoration_claim_cancelled",
    label: "Restoration claim cancelled",
  },
  {
    value: "subsidy_created",
    label: "Subsidy created",
  },
  {
    value: "subsidy_updated",
    label: "Subsidy updated",
  },
  {
    value: "subsidy_activated",
    label: "Subsidy activated",
  },
  {
    value: "subsidy_deactivated",
    label: "Subsidy deactivated",
  },
  {
    value: "credit_issued",
    label: "Credit issued",
  },
  {
    value: "credit_adjusted",
    label: "Credit adjusted",
  },
  {
    value: "credit_retired",
    label: "Credit retired",
  },
  {
    value: "deal_cancelled",
    label: "Deal cancelled",
  },
  {
    value: "deal_failed",
    label: "Deal failed",
  },
  {
    value: "deal_completed",
    label: "Deal completed",
  },
  {
    value: "listing_created",
    label: "Listing created",
  },
  {
    value: "listing_updated",
    label: "Listing updated",
  },
  {
    value: "listing_paused",
    label: "Listing paused",
  },
  {
    value: "listing_closed",
    label: "Listing closed",
  },
  {
    value: "document_approved",
    label: "Document approved",
  },
  {
    value: "document_rejected",
    label: "Document rejected",
  },
  {
    value: "admin_action",
    label: "Admin action",
  },
  {
    value: "system_action",
    label: "System action",
  },
];

const TARGET_OPTIONS = [
  {
    value: "",
    label: "All targets",
  },
  {
    value: "User",
    label: "User",
  },
  {
    value: "RestorationSite",
    label: "Restoration site",
  },
  {
    value: "RestorationClaim",
    label: "Restoration claim",
  },
  {
    value: "SubsidyScheme",
    label: "Subsidy scheme",
  },
  {
    value: "CreditLedger",
    label: "Credit ledger",
  },
  {
    value: "Deal",
    label: "Deal",
  },
  {
    value: "MarketplaceListing",
    label: "Marketplace listing",
  },
  {
    value: "Measurement",
    label: "Measurement",
  },
  {
    value: "Document",
    label: "Document",
  },
  {
    value: "System",
    label: "System",
  },
];

function formatAction(action) {
  if (!action) {
    return "Unknown action";
  }

  return action
    .split("_")
    .map(
      (part) =>
        part.charAt(0).toUpperCase() +
        part.slice(1),
    )
    .join(" ");
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString(
    undefined,
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    },
  );
}

function getRoleBadgeClass(role) {
  switch (role) {
    case "admin":
      return "bg-emerald-50 text-emerald-700";

    case "industry":
      return "bg-emerald-50 text-emerald-700";

    case "recycler":
      return "bg-sky-50 text-sky-700";

    case "buyer":
      return "bg-violet-50 text-violet-700";

    case "system":
      return "bg-slate-100 text-slate-600";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

function AuditRow({ item }) {
  const actorRole =
    item?.actor?.role ||
    "system";

  const targetType =
    item?.target?.type ||
    "System";

  return (
    <article className="border-b border-slate-100 px-4 py-5 last:border-b-0 sm:px-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500 ring-1 ring-slate-100">
            <ShieldCheck
              className="h-5 w-5"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {formatAction(
                  item?.action,
                )}
              </span>

              <span
                className={[
                  "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                  getRoleBadgeClass(
                    actorRole,
                  ),
                ].join(" ")}
              >
                {actorRole}
              </span>
            </div>

            <p className="mt-1 text-sm leading-6 text-slate-600">
              {item?.description ||
                "No description available."}
            </p>

            {item?.reason && (
              <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Reason
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-600">
                  {item.reason}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 lg:min-w-48 lg:text-right">
          <div className="flex items-center gap-2 text-xs text-slate-400 lg:justify-end">
            <Clock3
              className="h-3.5 w-3.5"
              aria-hidden="true"
            />

            {formatDate(
              item?.occurredAt ||
                item?.createdAt,
            )}
          </div>

          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 lg:justify-end">
            <UserRound
              className="h-3.5 w-3.5"
              aria-hidden="true"
            />

            <span>
              Actor:{" "}
              <span className="font-medium text-slate-700">
                {actorRole}
              </span>
            </span>
          </div>

          <div className="mt-1 text-xs text-slate-400 lg:text-right">
            Target:{" "}
            <span className="font-medium text-slate-500">
              {targetType}
            </span>
          </div>
        </div>
      </div>

      {item?.changes && (
        <details className="mt-4 rounded-xl border border-slate-100 bg-slate-50">
          <summary className="cursor-pointer px-3 py-2.5 text-xs font-semibold text-slate-600">
            View change snapshot
          </summary>

          <div className="grid gap-3 border-t border-slate-100 p-3 md:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Fields
              </p>

              <p className="mt-1 text-xs text-slate-600">
                {Array.isArray(
                  item.changes.fields,
                )
                  ? item.changes.fields.join(
                      ", ",
                    )
                  : "—"}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Audit ID
              </p>

              <p className="mt-1 break-all font-mono text-xs text-slate-600">
                {item?.auditId ||
                  "—"}
              </p>
            </div>
          </div>
        </details>
      )}
    </article>
  );
}

export default function AdminAuditLog() {
  const [items, setItems] =
    useState([]);

  const [pagination, setPagination] =
    useState({
      page: 1,
      limit: 50,
      total: 0,
      totalPages: 0,
    });

  const [action, setAction] =
    useState("");

  const [targetType, setTargetType] =
    useState("");

  const [actorUserId, setActorUserId] =
    useState("");

  const [targetId, setTargetId] =
    useState("");

  const [appliedFilters, setAppliedFilters] =
    useState({
      action: "",
      targetType: "",
      actorUserId: "",
      targetId: "",
    });

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  const loadLogs = useCallback(
    async ({
      page = 1,
      filters = appliedFilters,
    } = {}) => {
      setLoading(true);
      setError(null);

      try {
        const result =
          await getAuditLogs({
            page,
            limit: 50,
            ...filters,
          });

        setItems(
          Array.isArray(
            result?.items,
          )
            ? result.items
            : [],
        );

        setPagination(
          result?.pagination ?? {
            page,
            limit: 50,
            total: 0,
            totalPages: 0,
          },
        );
      } catch (err) {
        setError(
          err?.message ||
            "Unable to load audit logs.",
        );
      } finally {
        setLoading(false);
      }
    },
    [appliedFilters],
  );

  useEffect(() => {
    loadLogs({
      page: 1,
      filters: appliedFilters,
    });
  }, []);

  function handleApplyFilters(event) {
    event.preventDefault();

    const nextFilters = {
      action,
      targetType,
      actorUserId:
        actorUserId.trim(),
      targetId:
        targetId.trim(),
    };

    setAppliedFilters(
      nextFilters,
    );

    loadLogs({
      page: 1,
      filters: nextFilters,
    });
  }

  function handleResetFilters() {
    const emptyFilters = {
      action: "",
      targetType: "",
      actorUserId: "",
      targetId: "",
    };

    setAction("");
    setTargetType("");
    setActorUserId("");
    setTargetId("");
    setAppliedFilters(
      emptyFilters,
    );

    loadLogs({
      page: 1,
      filters: emptyFilters,
    });
  }

  function handlePreviousPage() {
    if (pagination.page <= 1) {
      return;
    }

    loadLogs({
      page: pagination.page - 1,
      filters: appliedFilters,
    });
  }

  function handleNextPage() {
    if (
      pagination.page >=
      pagination.totalPages
    ) {
      return;
    }

    loadLogs({
      page: pagination.page + 1,
      filters: appliedFilters,
    });
  }

  const summary = useMemo(() => {
    if (!pagination.total) {
      return "No audit events";
    }

    return `${pagination.total.toLocaleString()} audit event${
      pagination.total === 1
        ? ""
        : "s"
    }`;
  }, [pagination.total]);

  return (
    <WorkspaceLayout role="admin">
      <PageHeader
        role="admin"
        eyebrow="Administration"
        title="Audit Log"
        description="Review administrative and system activity across ReLeaf."
      />

      <div className="mt-6">
        <SectionCard
          title="Activity history"
          description="Audit records are read-only and cannot be modified or deleted."
        >
          <form
            onSubmit={
              handleApplyFilters
            }
            className="space-y-4"
          >
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Action
                </span>

                <select
                  value={action}
                  onChange={(event) =>
                    setAction(
                      event.target.value,
                    )
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  {ACTION_OPTIONS.map(
                    (option) => (
                      <option
                        key={
                          option.value
                        }
                        value={
                          option.value
                        }
                      >
                        {option.label}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Target
                </span>

                <select
                  value={
                    targetType
                  }
                  onChange={(event) =>
                    setTargetType(
                      event.target.value,
                    )
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  {TARGET_OPTIONS.map(
                    (option) => (
                      <option
                        key={
                          option.value
                        }
                        value={
                          option.value
                        }
                      >
                        {option.label}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Actor User ID
                </span>

                <div className="relative">
                  <UserRound
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300"
                    aria-hidden="true"
                  />

                  <input
                    value={
                      actorUserId
                    }
                    onChange={(event) =>
                      setActorUserId(
                        event.target.value,
                      )
                    }
                    placeholder="MongoDB ObjectId"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Target ID
                </span>

                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300"
                    aria-hidden="true"
                  />

                  <input
                    value={targetId}
                    onChange={(event) =>
                      setTargetId(
                        event.target.value,
                      )
                    }
                    placeholder="MongoDB ObjectId"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </label>
            </div>

            <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Filter
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                />
                {summary}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={
                    handleResetFilters
                  }
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-800"
                >
                  Reset
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Search
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  Apply filters
                </button>
              </div>
            </div>
          </form>
        </SectionCard>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Recent events
            </h2>

            <p className="mt-0.5 text-xs text-slate-400">
              Newest audit events appear first.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              loadLogs({
                page:
                  pagination.page,
                filters:
                  appliedFilters,
              })
            }
            disabled={loading}
            aria-label="Refresh audit logs"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700 disabled:opacity-50"
          >
            <RefreshCw
              className={[
                "h-4 w-4",
                loading
                  ? "animate-spin"
                  : "",
              ].join(" ")}
              aria-hidden="true"
            />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center px-6 py-16">
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-600" />
              Loading audit history...
            </div>
          </div>
        ) : error ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-semibold text-slate-800">
              Unable to load audit history
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {error}
            </p>

            <button
              type="button"
              onClick={() =>
                loadLogs({
                  page: 1,
                  filters:
                    appliedFilters,
                })
              }
              className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-50 text-slate-400">
              <ShieldCheck
                className="h-5 w-5"
                aria-hidden="true"
              />
            </div>

            <p className="mt-4 text-sm font-semibold text-slate-800">
              No audit events found
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Try changing your filters.
            </p>
          </div>
        ) : (
          <>
            <div>
              {items.map((item) => (
                <AuditRow
                  key={
                    item._id ||
                    item.auditId
                  }
                  item={item}
                />
              ))}
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-400">
                Page{" "}
                <span className="font-semibold text-slate-600">
                  {pagination.page}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-600">
                  {pagination.totalPages ||
                    1}
                </span>
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={
                    handlePreviousPage
                  }
                  disabled={
                    pagination.page <=
                    1
                  }
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  Previous
                </button>

                <button
                  type="button"
                  onClick={
                    handleNextPage
                  }
                  disabled={
                    pagination.page >=
                    pagination.totalPages
                  }
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </WorkspaceLayout>
  );
}
