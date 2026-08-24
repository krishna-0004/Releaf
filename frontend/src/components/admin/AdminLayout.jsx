// src/components/admin/AdminLayout.jsx

import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  FileCheck2,
  Landmark,
  ScrollText,
  Menu,
  X,
  Leaf,
  LogOut,
  Bell,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext.jsx";

const NAVIGATION = [
  {
    label: "Overview",
    to: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Registrations",
    to: "/admin/registrations",
    icon: ClipboardCheck,
  },
  {
    label: "User Directory",
    to: "/admin/users",
    icon: Users,
  },
  {
    label: "Restoration Claims",
    to: "/admin/restoration-claims",
    icon: FileCheck2,
  },
  {
    label: "Subsidy Schemes",
    to: "/admin/subsidy-schemes",
    icon: Landmark,
  },
  {
    label: "Audit Log",
    to: "/admin/audit-log",
    icon: ScrollText,
  },
];

function getAdminName(user) {
  return (
    user?.contact?.personName ||
    user?.name ||
    user?.companyName ||
    "Administrator"
  );
}

function getAdminEmail(user) {
  return user?.contact?.email || user?.email || "Admin account";
}

function getInitials(value) {
  return String(value || "Admin")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function Sidebar({ user, logout, mobile = false, onNavigate, onClose }) {
  const name = getAdminName(user);
  const email = getAdminEmail(user);
  const initials = getInitials(name);

  return (
    <aside
      className={[
        "flex h-full flex-col bg-white",
        mobile ? "w-full" : "border-r border-slate-200",
      ].join(" ")}
    >
      <div className="flex h-20 shrink-0 items-center justify-between border-b border-slate-100 px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20">
            <Leaf className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <p className="text-[16px] font-bold tracking-tight text-slate-950">
              ReLeaf
            </p>

            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Administration
            </p>
          </div>
        </div>

        {mobile && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          Workspace
        </p>

        <nav aria-label="Administration navigation" className="mt-3 space-y-1">
          {NAVIGATION.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/admin/dashboard"}
              onClick={onNavigate}
              className={({ isActive }) =>
                [
                  "group relative flex min-h-11 items-center gap-3 rounded-xl px-3.5",
                  "text-[13px] font-semibold transition-all duration-150",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30",
                  isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-950",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-emerald-600" />
                  )}

                  <Icon
                    className={[
                      "h-4.5 w-4.5 shrink-0",
                      isActive
                        ? "text-emerald-600"
                        : "text-slate-400 group-hover:text-slate-600",
                    ].join(" ")}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <span className="min-w-0 flex-1 truncate">{label}</span>

                  {isActive && (
                    <ChevronRight
                      className="h-4 w-4 text-emerald-500"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-100 p-3">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-700 ring-1 ring-slate-200">
              {initials || "AD"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {name}
              </p>

              <p className="truncate text-xs text-slate-500">{email}</p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-white px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700 ring-1 ring-slate-100">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            Administrator
          </div>

          <button
            type="button"
            onClick={logout}
            className="mt-2 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-red-700"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  const currentPage = NAVIGATION.find((item) =>
    item.to === "/admin/dashboard"
      ? location.pathname === item.to
      : location.pathname.startsWith(item.to),
  );

  const adminName = getAdminName(user);
  const initials = getInitials(adminName);

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-900">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:block">
        <Sidebar user={user} logout={logout} />
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 w-72 shadow-2xl transition-transform duration-300 lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <Sidebar
          user={user}
          logout={logout}
          mobile
          onClose={() => setMobileOpen(false)}
          onNavigate={() => setMobileOpen(false)}
        />
      </aside>

      {/* Main */}
      <div className="min-h-screen lg:pl-72">
        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
          <div className="flex h-20 items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                  Admin workspace
                </p>

                <h2 className="mt-1 truncate text-sm font-bold text-slate-950 sm:text-base">
                  {currentPage?.label || "Administration"}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Notifications"
                className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <Bell
                  className="h-5 w-5"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-600 ring-2 ring-white" />
              </button>

              <div className="hidden h-8 w-px bg-slate-200 sm:block" />

              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-900">
                  {adminName}
                </p>

                <p className="mt-0.5 text-[11px] text-slate-500">
                  Administrator · Active
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                {initials || "AD"}
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="min-h-[calc(100vh-5rem)] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-360">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
