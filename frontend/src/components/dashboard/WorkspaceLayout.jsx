// src/components/layout/WorkspaceLayout.jsx

import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  ClipboardList,
  ShoppingBag,
  ShieldCheck,
  BadgeIndianRupee,
  Leaf,
  ReceiptText,
  UserRound,
  Users,
  FileCheck2,
  ScrollText,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Activity,
} from "lucide-react";

import NotificationBell from "../notifications/NotificationBell.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const ROLE_CONFIG = {
  industry: {
    label: "Industry",
    logo: "bg-emerald-600",
    active: "bg-emerald-50 text-emerald-700",
    activeIcon: "bg-emerald-100 text-emerald-700",
    soft: "bg-emerald-50",
    text: "text-emerald-700",
    ring: "ring-emerald-600/10",

    items: [
      {
        label: "Dashboard",
        path: "/industry/dashboard",
        icon: LayoutDashboard,
      },
      {
        label: "Facility Data Intake",
        path: "/industry/facility-data",
        icon: Building2,
      },
      {
        label: "Recovery Score",
        path: "/industry/score",
        icon: Activity,
      },
      {
        label: "Marketplace",
        path: "/industry/marketplace",
        icon: ShoppingBag,
      },
      {
        label: "Compliance Early-Warning",
        path: "/industry/compliance",
        icon: ShieldCheck,
      },
      {
        label: "Subsidy Discovery",
        path: "/industry/subsidies",
        icon: BadgeIndianRupee,
      },
      {
        label: "Nitrogen Credits",
        path: "/industry/nitrogen-credits",
        icon: Leaf,
      },
      {
        label: "Transactions / Order History",
        path: "/industry/transactions",
        icon: ReceiptText,
      },
      {
        label: "Profile / My Documents",
        path: "/industry/profile",
        icon: UserRound,
      },
    ],
  },

  recycler: {
    label: "Recycler",
    logo: "bg-sky-600",
    active: "bg-sky-50 text-sky-700",
    activeIcon: "bg-sky-100 text-sky-700",
    soft: "bg-sky-50",
    text: "text-sky-700",
    ring: "ring-sky-600/10",

    items: [
      {
        label: "Dashboard",
        path: "/recycler/dashboard",
        icon: LayoutDashboard,
      },
      {
        label: "Product Listings",
        path: "/recycler/products",
        icon: ClipboardList,
      },
      {
        label: "Marketplace",
        path: "/recycler/marketplace",
        icon: ShoppingBag,
      },
      {
        label: "Subsidy Discovery",
        path: "/recycler/subsidies",
        icon: BadgeIndianRupee,
      },
      {
        label: "Nitrogen Credits",
        path: "/recycler/nitrogen-credits",
        icon: Leaf,
      },
      {
        label: "Transactions / Order History",
        path: "/recycler/transactions",
        icon: ReceiptText,
      },
      {
        label: "Profile / My Documents",
        path: "/recycler/profile",
        icon: UserRound,
      },
    ],
  },

  buyer: {
    label: "Buyer",
    logo: "bg-violet-600",
    active: "bg-violet-50 text-violet-700",
    activeIcon: "bg-violet-100 text-violet-700",
    soft: "bg-violet-50",
    text: "text-violet-700",
    ring: "ring-violet-600/10",

    items: [
      {
        label: "Dashboard",
        path: "/buyer/dashboard",
        icon: LayoutDashboard,
      },
      {
        label: "Marketplace",
        path: "/buyer/marketplace",
        icon: ShoppingBag,
      },
      {
        label: "Transactions / Order History",
        path: "/buyer/transactions",
        icon: ReceiptText,
      },
      {
        label: "Profile / My Documents",
        path: "/buyer/profile",
        icon: UserRound,
      },
    ],
  },

  admin: {
    label: "Admin",
    logo: "bg-slate-950",
    active: "bg-slate-950 text-white",
    activeIcon: "bg-white/10 text-white",
    soft: "bg-slate-100",
    text: "text-slate-800",
    ring: "ring-slate-950/10",

    items: [
      {
        label: "Dashboard",
        path: "/admin/dashboard",
        icon: LayoutDashboard,
      },
      {
        label: "Pending Approvals Queue",
        path: "/admin/registrations",
        icon: FileCheck2,
      },
      {
        label: "User Directory",
        path: "/admin/users",
        icon: Users,
      },
      {
        label: "Restoration Claims Review",
        path: "/admin/restoration-claims",
        icon: ShieldCheck,
      },
      {
        label: "Subsidy Scheme Registry",
        path: "/admin/subsidy-schemes",
        icon: BadgeIndianRupee,
      },
      {
        label: "Audit Log",
        path: "/admin/audit-log",
        icon: ScrollText,
      },
    ],
  },
};

function getDisplayName(user) {
  return (
    user?.companyName ||
    user?.company?.name ||
    user?.legalBusinessName ||
    user?.name ||
    user?.contactPerson ||
    user?.contact?.personName ||
    "ReLeaf user"
  );
}

function getEmail(user) {
  return user?.email || user?.contact?.email || "Active account";
}

function getInitials(value) {
  const initials = String(value)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return initials || "RL";
}

function Brand({ config }) {
  return (
    <div className="flex h-19.5 items-center gap-3 border-b border-slate-100 px-5">
      <div
        className={[
          "flex h-10 w-10 shrink-0 items-center justify-center",
          "rounded-xl text-lg font-black text-white shadow-sm",
          config.logo,
        ].join(" ")}
      >
        R
      </div>

      <div className="min-w-0">
        <p className="text-[17px] font-bold tracking-tight text-slate-950">
          ReLeaf
        </p>

        <p
          className={[
            "text-[10px] font-bold uppercase tracking-[0.2em]",
            config.text,
          ].join(" ")}
        >
          {config.label}
        </p>
      </div>
    </div>
  );
}

function Navigation({ config, onNavigate }) {
  return (
    <div className="flex-1 overflow-y-auto px-3 py-5">
      <p className="px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
        Workspace
      </p>

      <nav aria-label={`${config.label} navigation`} className="mt-3 space-y-1">
        {config.items.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            onClick={onNavigate}
            className={({ isActive }) =>
              [
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5",
                "text-[13px] font-semibold transition-all duration-200",
                "focus:outline-none focus-visible:ring-2",
                "focus-visible:ring-emerald-600 focus-visible:ring-offset-1",

                isActive
                  ? config.active
                  : [
                      "text-slate-600",
                      "hover:bg-slate-50 hover:text-slate-950",
                    ].join(" "),
              ].join(" ")
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className={[
                      "absolute left-0 top-1/2 h-6 w-0.5",
                      "-translate-y-1/2 rounded-full",
                      config.logo,
                    ].join(" ")}
                  />
                )}

                <span
                  className={[
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    "transition-all duration-200",
                    isActive
                      ? config.activeIcon
                      : "text-slate-400 group-hover:bg-white group-hover:text-slate-600",
                  ].join(" ")}
                >
                  <Icon
                    aria-hidden="true"
                    className="h-4.25 w-4.25"
                    strokeWidth={1.8}
                  />
                </span>

                <span className="min-w-0 flex-1 leading-5">{label}</span>

                {isActive && (
                  <ChevronRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 opacity-60"
                    strokeWidth={1.8}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function AccountCard({ config, displayName, email, initials, onLogout }) {
  return (
    <div className="border-t border-slate-100 p-3">
      <div
        className={[
          "rounded-2xl border border-slate-200 p-3",
          config.soft,
        ].join(" ")}
      >
        <div className="flex items-center gap-3">
          <div
            className={[
              "flex h-9 w-9 shrink-0 items-center justify-center",
              "rounded-full bg-white text-xs font-bold shadow-sm",
              "ring-1",
              config.ring,
              config.text,
            ].join(" ")}
          >
            {initials}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {displayName}
            </p>

            <p className="truncate text-xs text-slate-500">{email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className={[
            "mt-3 flex w-full items-center gap-2 rounded-xl",
            "bg-white/80 px-3 py-2 text-left text-xs font-semibold",
            "text-slate-600 transition-all duration-150",
            "hover:bg-white hover:text-red-600",
            "focus:outline-none focus-visible:ring-2",
            "focus-visible:ring-emerald-600 focus-visible:ring-offset-1",
          ].join(" ")}
        >
          <LogOut aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
          Sign out
        </button>
      </div>
    </div>
  );
}

function MobileSidebar({
  open,
  config,
  displayName,
  email,
  initials,
  onClose,
  onLogout,
}) {
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 flex w-70 flex-col",
          "border-r border-slate-200 bg-white shadow-xl",
          "transition-transform duration-200 ease-out lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="relative">
            <Brand config={config} />

            <button
              type="button"
              aria-label="Close navigation"
              onClick={onClose}
              className={[
                "absolute right-3 top-1/2 -translate-y-1/2",
                "rounded-lg p-2 text-slate-500",
                "transition hover:bg-slate-100 hover:text-slate-900",
                "focus:outline-none focus-visible:ring-2",
                "focus-visible:ring-emerald-600",
              ].join(" ")}
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>

          <Navigation config={config} onNavigate={onClose} />

          <AccountCard
            config={config}
            displayName={displayName}
            email={email}
            initials={initials}
            onLogout={onLogout}
          />
        </div>
      </aside>
    </>
  );
}

export default function WorkspaceLayout({ role, children }) {
  const { user, logout } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);

  const config = ROLE_CONFIG[role] || ROLE_CONFIG.industry;

  const displayName = getDisplayName(user);
  const email = getEmail(user);
  const initials = getInitials(displayName);

  const handleLogout = async () => {
    try {
      if (typeof logout === "function") {
        await logout();
      }
    } finally {
      window.location.assign("/login");
    }
  };

  const headerDescription =
    role === "admin"
      ? "Review, govern and audit ReLeaf."
      : "Your role-specific ReLeaf workspace.";

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-900">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-69 border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <Brand config={config} />

        <Navigation config={config} />

        <AccountCard
          config={config}
          displayName={displayName}
          email={email}
          initials={initials}
          onLogout={handleLogout}
        />
      </aside>

      {/* Mobile navigation */}
      <MobileSidebar
        open={mobileOpen}
        config={config}
        displayName={displayName}
        email={email}
        initials={initials}
        onClose={() => setMobileOpen(false)}
        onLogout={handleLogout}
      />

      {/* Main application */}
      <div className="min-h-screen lg:pl-69">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-19.5 items-center justify-between border-b border-slate-200 bg-white/95 px-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)] backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* Mobile menu */}
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className={[
                "rounded-xl p-2 text-slate-600 lg:hidden",
                "transition hover:bg-slate-100 hover:text-slate-900",
                "focus:outline-none focus-visible:ring-2",
                "focus-visible:ring-emerald-600",
              ].join(" ")}
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p
                className={[
                  "text-[10px] font-bold uppercase tracking-[0.18em]",
                  config.text,
                ].join(" ")}
              >
                {config.label} workspace
              </p>

              <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                {headerDescription}
              </p>
            </div>
          </div>

          {/* Header account */}
          {/* Header account */}
          <div className="flex shrink-0 items-center gap-3">
            <NotificationBell />

            <div className="hidden text-right sm:block">
              <p className="max-w-47.5 truncate text-xs font-semibold text-slate-900">
                {displayName}
              </p>

              <p className="text-[11px] text-slate-500">
                {config.label} · Active
              </p>
            </div>

            <div
              className={[
                "flex h-9 w-9 items-center justify-center",
                "rounded-full text-xs font-bold shadow-sm ring-1",
                config.soft,
                config.text,
                config.ring,
              ].join(" ")}
            >
              {initials}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-350">{children}</div>
        </main>
      </div>
    </div>
  );
}

export { ROLE_CONFIG };
