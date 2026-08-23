// src/pages/admin/AdminRegistrations.jsx

import { useCallback, useEffect, useMemo, useState } from "react";

import { Link, useSearchParams } from "react-router-dom";

import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  AlertCircle,
  Building2,
  Factory,
  Recycle,
  ShoppingBag,
  ArrowUpRight,
  SlidersHorizontal,
} from "lucide-react";

import { getAdminRegistrations } from "../../services/admin.service.js";

import RegistrationStatusBadge from "../../components/admin/RegistrationStatusBadge.jsx";

const STATUS_OPTIONS = [
  {
    value: "pending",
    label: "Pending",
  },
  {
    value: "active",
    label: "Approved",
  },
  {
    value: "rejected",
    label: "Rejected",
  },
  {
    value: "suspended",
    label: "Suspended",
  },
];

const ROLE_OPTIONS = [
  {
    value: "",
    label: "All roles",
  },
  {
    value: "industry",
    label: "Industry",
  },
  {
    value: "recycler",
    label: "Recycler",
  },
  {
    value: "buyer",
    label: "Buyer",
  },
];

const ROLE_META = {
  industry: {
    label: "Industry",
    icon: Factory,
    className: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  },
  recycler: {
    label: "Recycler",
    icon: Recycle,
    className: "bg-sky-50 text-sky-700 ring-sky-600/15",
  },
  buyer: {
    label: "Buyer",
    icon: ShoppingBag,
    className: "bg-violet-50 text-violet-700 ring-violet-600/15",
  },
};

function formatRole(role) {
  return ROLE_META[role]?.label || "—";
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatRelativeDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return "Today";
  }

  if (diffDays === 1) {
    return "Yesterday";
  }

  if (diffDays > 1 && diffDays < 7) {
    return `${diffDays} days ago`;
  }

  return formatDate(value);
}

function getApplicantName(item) {
  return (
    item.company?.name ||
    item.company?.legalName ||
    item.contact?.personName ||
    "Unnamed applicant"
  );
}

function getInitials(name) {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getRoleMeta(role) {
  return (
    ROLE_META[role] || {
      label: formatRole(role),
      icon: Building2,
      className: "bg-slate-100 text-slate-600 ring-slate-500/15",
    }
  );
}

function QueueSkeleton() {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({
        length: 6,
      }).map((_, index) => (
        <div key={index} className="animate-pulse px-5 py-5">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-slate-200" />

            <div className="min-w-0 flex-1">
              <div className="h-3.5 w-44 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-56 rounded bg-slate-100" />
            </div>

            <div className="hidden h-7 w-20 rounded-full bg-slate-100 sm:block" />
            <div className="hidden h-8 w-20 rounded-lg bg-slate-100 md:block" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="px-6 py-20 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 ring-1 ring-inset ring-slate-200">
        <ClipboardList className="h-6 w-6" aria-hidden="true" />
      </div>

      <h2 className="mt-5 text-base font-bold text-slate-900">
        No registrations found
      </h2>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        There are no applications matching the current filters. Try changing the
        status, role, or search query.
      </p>
    </div>
  );
}

function RoleBadge({ role }) {
  const meta = getRoleMeta(role);
  const Icon = meta.icon;

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full",
        "px-2.5 py-1 text-[11px] font-bold",
        "ring-1 ring-inset",
        meta.className,
      ].join(" ")}
    >
      <Icon className="h-3 w-3" strokeWidth={2} aria-hidden="true" />

      {meta.label}
    </span>
  );
}

function DocumentIndicator({ document }) {
  const filename = document?.originalFilename || "Missing";

  const exists = Boolean(document);

  return (
    <div
      className={[
        "flex min-w-0 items-center gap-2.5",
        exists ? "text-slate-600" : "text-red-500",
      ].join(" ")}
    >
      <span
        className={[
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
          exists ? "bg-slate-100 text-slate-500" : "bg-red-50 text-red-500",
        ].join(" ")}
      >
        <FileText className="h-4 w-4" aria-hidden="true" />
      </span>

      <div className="min-w-0">
        <p
          className={[
            "max-w-44 truncate text-xs font-semibold",
            exists ? "text-slate-700" : "text-red-600",
          ].join(" ")}
          title={filename}
        >
          {filename}
        </p>

        <p className="mt-0.5 text-[11px] text-slate-400">
          {exists ? "Document submitted" : "Document missing"}
        </p>
      </div>
    </div>
  );
}

export default function AdminRegistrations() {
  const [searchParams, setSearchParams] = useSearchParams();

  const status = searchParams.get("status") || "pending";

  const role = searchParams.get("role") || "";

  const initialSearch = searchParams.get("search") || "";

  const pageValue = Number(searchParams.get("page") || "1");

  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;

  const [search, setSearch] = useState(initialSearch);

  const [data, setData] = useState({
    items: [],
    pagination: {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  });

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(null);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getAdminRegistrations({
        status,
        role: role || undefined,
        search: initialSearch || undefined,
        page,
        limit: 20,
      });

      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Unable to load registrations.");
    } finally {
      setLoading(false);
    }
  }, [status, role, initialSearch, page]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  const updateFilters = useCallback(
    (updates) => {
      const next = new URLSearchParams(searchParams);

      Object.entries(updates).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      });

      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  const handleSearchSubmit = (event) => {
    event.preventDefault();

    updateFilters({
      search: search.trim(),
      page: 1,
    });
  };

  const handleClearSearch = () => {
    setSearch("");

    updateFilters({
      search: "",
      page: 1,
    });
  };

  const pagination = data.pagination || {};

  const items = data.items || [];

  const showingText =
    pagination.total > 0
      ? `Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(
          pagination.page * pagination.limit,
          pagination.total,
        )} of ${pagination.total}`
      : "0 applications";

  const title = useMemo(() => {
    if (status === "pending") {
      return "Pending registrations";
    }

    if (status === "active") {
      return "Approved registrations";
    }

    if (status === "rejected") {
      return "Rejected registrations";
    }

    return "Suspended registrations";
  }, [status]);

  const currentStatusLabel =
    STATUS_OPTIONS.find((option) => option.value === status)?.label ||
    "Pending";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#f6f8f7]">
      <div className="mx-auto w-full max-w-375 px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-7">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700 ring-1 ring-inset ring-emerald-100">
                  <ClipboardList className="h-3 w-3" aria-hidden="true" />
                  Registration review
                </span>

                <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-slate-500 ring-1 ring-inset ring-slate-200">
                  {currentStatusLabel}
                </span>
              </div>

              <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                {title}
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Review applicant information, submitted documents, and
                registration status from one workspace.
              </p>
            </div>

            <button
              type="button"
              onClick={loadRegistrations}
              disabled={loading}
              className={[
                "inline-flex min-h-11 shrink-0 items-center",
                "justify-center gap-2 rounded-xl",
                "border border-slate-200 bg-white",
                "px-4 text-sm font-semibold text-slate-700",
                "shadow-sm transition-all duration-200",
                "hover:-translate-y-0.5 hover:border-slate-300",
                "hover:bg-slate-50 hover:shadow-md",
                "focus:outline-none focus-visible:ring-2",
                "focus-visible:ring-emerald-600",
                "focus-visible:ring-offset-2",
                "disabled:cursor-not-allowed disabled:opacity-60",
              ].join(" ")}
            >
              <RefreshCw
                className={["h-4 w-4", loading ? "animate-spin" : ""].join(" ")}
                aria-hidden="true"
              />
              Refresh queue
            </button>
          </div>
        </header>

        {/* Main queue */}
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_10px_35px_rgba(15,23,42,0.05)]">
          {/* Filters */}
          <div className="border-b border-slate-100 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2 pb-3 lg:hidden">
              <SlidersHorizontal
                className="h-4 w-4 text-slate-400"
                aria-hidden="true"
              />

              <span className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                Filters
              </span>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row">
              <form
                onSubmit={handleSearchSubmit}
                className="relative min-w-0 flex-1"
              >
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search company, applicant or email"
                  className={[
                    "h-11 w-full rounded-xl",
                    "border border-slate-200",
                    "bg-slate-50 pl-10 pr-24",
                    "text-sm text-slate-900",
                    "outline-none transition-all",
                    "placeholder:text-slate-400",
                    "hover:border-slate-300",
                    "focus:border-emerald-500",
                    "focus:bg-white",
                    "focus:ring-4",
                    "focus:ring-emerald-500/10",
                  ].join(" ")}
                />

                {search && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    Clear
                  </button>
                )}

                {!search && (
                  <button
                    type="submit"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    Search
                  </button>
                )}
              </form>

              <select
                value={status}
                onChange={(event) =>
                  updateFilters({
                    status: event.target.value,
                    page: 1,
                  })
                }
                className={[
                  "h-11 min-w-40 rounded-xl",
                  "border border-slate-200",
                  "bg-white px-3.5",
                  "text-sm font-semibold text-slate-700",
                  "outline-none transition",
                  "hover:border-slate-300",
                  "focus:border-emerald-500",
                  "focus:ring-4",
                  "focus:ring-emerald-500/10",
                ].join(" ")}
                aria-label="Filter by status"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <select
                value={role}
                onChange={(event) =>
                  updateFilters({
                    role: event.target.value,
                    page: 1,
                  })
                }
                className={[
                  "h-11 min-w-40 rounded-xl",
                  "border border-slate-200",
                  "bg-white px-3.5",
                  "text-sm font-semibold text-slate-700",
                  "outline-none transition",
                  "hover:border-slate-300",
                  "focus:border-emerald-500",
                  "focus:ring-4",
                  "focus:ring-emerald-500/10",
                ].join(" ")}
                aria-label="Filter by role"
              >
                {ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-slate-400">
                {pagination.total || 0} application
                {pagination.total === 1 ? "" : "s"} in this view
              </p>

              {(search || role) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");

                    updateFilters({
                      search: "",
                      role: "",
                      page: 1,
                    });
                  }}
                  className="text-xs font-semibold text-emerald-700 transition hover:text-emerald-800"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="m-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:m-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-red-500 shadow-sm">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="font-bold">Couldn't load registrations</p>

                <p className="mt-1 leading-5 text-red-700">{error}</p>

                <button
                  type="button"
                  onClick={loadRegistrations}
                  className="mt-3 rounded-lg font-semibold text-red-700 underline underline-offset-2 transition hover:text-red-900"
                >
                  Try again
                </button>
              </div>
            </div>
          )}

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-212.5 text-left">
              <thead className="border-y border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Applicant
                  </th>

                  <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Role
                  </th>

                  <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Submitted
                  </th>

                  <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Document
                  </th>

                  <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Status
                  </th>

                  <th className="px-5 py-3.5 text-right text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="p-0">
                      <QueueSkeleton />
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-0">
                      <EmptyState />
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const applicantName = getApplicantName(item);

                    const initials = getInitials(applicantName);

                    return (
                      <tr
                        key={item.id}
                        className="group transition-all duration-200 hover:bg-emerald-50/[0.28]"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-600 ring-1 ring-inset ring-slate-200 transition group-hover:bg-emerald-50 group-hover:text-emerald-700 group-hover:ring-emerald-100">
                              {initials || "RL"}
                            </div>

                            <div className="min-w-0">
                              <p
                                className="max-w-64 truncate text-sm font-bold text-slate-900"
                                title={applicantName}
                              >
                                {applicantName}
                              </p>

                              <p
                                className="mt-1 max-w-64 truncate text-xs text-slate-500"
                                title={item.contact?.email}
                              >
                                {item.contact?.email || "No email"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <RoleBadge role={item.role} />
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-slate-700">
                            {formatDate(item.createdAt)}
                          </p>

                          <p className="mt-1 text-[11px] text-slate-400">
                            {formatRelativeDate(item.createdAt)}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <DocumentIndicator document={item.document} />
                        </td>

                        <td className="px-5 py-4">
                          <RegistrationStatusBadge status={item.status} />
                        </td>

                        <td className="px-5 py-4 text-right">
                          <Link
                            to={`/admin/registrations/${item.id || item._id}`}
                            className={[
                              "inline-flex h-9 items-center",
                              "justify-center gap-1.5",
                              "rounded-xl px-3",
                              "bg-slate-950",
                              "text-xs font-bold text-white",
                              "shadow-sm transition-all",
                              "duration-200",
                              "hover:-translate-y-0.5",
                              "hover:bg-emerald-600",
                              "hover:shadow-md",
                              "focus:outline-none",
                              "focus-visible:ring-2",
                              "focus-visible:ring-emerald-600",
                              "focus-visible:ring-offset-2",
                            ].join(" ")}
                          >
                            Review
                            <ArrowUpRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile list */}
          <div className="divide-y divide-slate-100 md:hidden">
            {loading ? (
              <QueueSkeleton />
            ) : items.length === 0 ? (
              <EmptyState />
            ) : (
              items.map((item) => {
                const applicantName = getApplicantName(item);

                const initials = getInitials(applicantName);

                return (
                  <Link
                    key={item.id}
                    to={`/admin/registrations/${item.id || item._id}`}
                    className="group block p-4 transition-all duration-200 hover:bg-emerald-50/30"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-600 ring-1 ring-inset ring-slate-200 transition group-hover:bg-emerald-50 group-hover:text-emerald-700">
                        {initials || "RL"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-950">
                              {applicantName}
                            </p>

                            <p className="mt-1 truncate text-xs text-slate-500">
                              {item.contact?.email || "No email"}
                            </p>
                          </div>

                          <RegistrationStatusBadge status={item.status} />
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <div className="rounded-xl bg-slate-50 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                              Role
                            </p>

                            <div className="mt-2">
                              <RoleBadge role={item.role} />
                            </div>
                          </div>

                          <div className="rounded-xl bg-slate-50 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                              Submitted
                            </p>

                            <p className="mt-2 text-xs font-semibold text-slate-700">
                              {formatDate(item.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3">
                          <DocumentIndicator document={item.document} />
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                          <span className="text-xs font-bold text-emerald-700">
                            Review application
                          </span>

                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition group-hover:bg-emerald-100 group-hover:text-emerald-700">
                            <ArrowUpRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {!loading && !error && pagination.total > 0 && (
            <div className="flex flex-col gap-4 border-t border-slate-100 bg-slate-50/40 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {showingText}
                </p>

                {pagination.totalPages > 1 && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Page {pagination.page} of {pagination.totalPages}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPreviousPage}
                  onClick={() =>
                    updateFilters({
                      page: pagination.page - 1,
                    })
                  }
                  className={[
                    "inline-flex h-9 items-center",
                    "gap-1.5 rounded-xl",
                    "border border-slate-200",
                    "bg-white px-3",
                    "text-xs font-semibold",
                    "text-slate-700",
                    "shadow-sm transition",
                    "hover:border-slate-300",
                    "hover:bg-slate-50",
                    "disabled:cursor-not-allowed",
                    "disabled:opacity-40",
                  ].join(" ")}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </button>

                <span className="hidden min-w-16 text-center text-xs font-bold text-slate-500 sm:block">
                  {pagination.page} / {pagination.totalPages}
                </span>

                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() =>
                    updateFilters({
                      page: pagination.page + 1,
                    })
                  }
                  className={[
                    "inline-flex h-9 items-center",
                    "gap-1.5 rounded-xl",
                    "border border-slate-200",
                    "bg-white px-3",
                    "text-xs font-semibold",
                    "text-slate-700",
                    "shadow-sm transition",
                    "hover:border-slate-300",
                    "hover:bg-slate-50",
                    "disabled:cursor-not-allowed",
                    "disabled:opacity-40",
                  ].join(" ")}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
