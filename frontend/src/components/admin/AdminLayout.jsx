// src/components/admin/AdminLayout.jsx

import { NavLink, Outlet } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard,
  ClipboardCheck,
  Menu,
  X,
  Leaf,
  LogOut,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

const navigation = [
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
];

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200/80 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20">
          <Leaf className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-bold tracking-tight text-slate-950">
            ReLeaf
          </p>
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Administration
          </p>
        </div>
      </div>

      <nav
        aria-label="Admin navigation"
        className="flex-1 space-y-1.5 overflow-y-auto p-3"
      >
        {navigation.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              [
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40",
                isActive
                  ? "bg-emerald-50 text-emerald-700 shadow-sm"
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
                    "h-5 w-5 shrink-0 transition-transform duration-200",
                    isActive
                      ? "text-emerald-600"
                      : "text-slate-400 group-hover:scale-105 group-hover:text-slate-600",
                  ].join(" ")}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 border-t border-slate-200/80 p-3">
        <div className="mb-2.5 rounded-xl border border-slate-200/70 bg-slate-50/80 px-3 py-3 transition-colors duration-200 hover:bg-slate-50">
          <p className="truncate text-sm font-semibold text-slate-900">
            {user?.contact?.personName || "Administrator"}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {user?.contact?.email || "Admin account"}
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-all duration-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
        >
          <LogOut
            className="h-5 w-5 transition-transform duration-200 group-hover:-translate-x-0.5"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          Sign out
        </button>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200/80 bg-white lg:block">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden"
        />
      )}

      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-2xl shadow-slate-900/10 transition-transform duration-300 ease-out lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 shrink-0 items-center justify-end border-b border-slate-200/80 px-3">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl p-2 text-slate-500 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1">
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center border-b border-slate-200/80 bg-white/90 px-4 shadow-sm shadow-slate-900/2 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            type="button"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
            className="mr-3 rounded-xl p-2 text-slate-600 transition-all duration-200 hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
              ReLeaf Administration
            </p>
            <p className="mt-0.5 hidden text-xs text-slate-500 sm:block">
              Review and manage platform registrations
            </p>
          </div>
        </header>

        <main className="min-h-[calc(100vh-4rem)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
