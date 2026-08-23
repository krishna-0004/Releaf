// src/pages/admin/AdminDashboard.jsx

import { Link } from "react-router-dom";
import {
  ArrowRight,
  ClipboardCheck,
  FileCheck2,
  ShieldCheck,
  Users,
} from "lucide-react";

const overviewItems = [
  {
    label: "Registration review",
    value: "Pending",
    description: "Applications awaiting admin action",
    icon: ClipboardCheck,
  },
  {
    label: "Verification",
    value: "Required",
    description: "Review submitted compliance documents",
    icon: FileCheck2,
  },
  {
    label: "Platform access",
    value: "Controlled",
    description: "Approve only verified registrations",
    icon: ShieldCheck,
  },
  {
    label: "Users",
    value: "Managed",
    description: "Monitor registered platform participants",
    icon: Users,
  },
];

export default function AdminDashboard() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="space-y-8">
        <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="absolute right-0 top-0 h-56 w-56 rounded-full bg-emerald-50 blur-3xl" />

          <div className="relative px-6 py-7 sm:px-8 sm:py-9">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-emerald-600"
                />
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">
                  Administration
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl lg:text-4xl">
                Platform oversight, kept simple.
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
                Review registrations, verify submitted information, and make
                decisions that keep the ReLeaf platform trustworthy.
              </p>

              <div className="mt-6">
                <Link
                  to="/admin/registrations"
                  className="group inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
                >
                  Open registration queue
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="Administration overview"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {overviewItems.map(({ label, value, description, icon: Icon }) => (
            <div
              key={label}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    {label}
                  </p>

                  <p className="mt-2 text-lg font-bold tracking-tight text-slate-950">
                    {value}
                  </p>
                </div>

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-600 transition duration-200 group-hover:bg-emerald-50 group-hover:text-emerald-700">
                  <Icon
                    className="h-5 w-5"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <p className="mt-3 text-xs leading-5 text-slate-500">
                {description}
              </p>
            </div>
          ))}
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">
                Primary workflow
              </p>

              <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-950">
                Registration management
              </h2>
            </div>

            <Link
              to="/admin/registrations"
              className="hidden text-sm font-semibold text-emerald-700 transition hover:text-emerald-800 sm:inline-flex sm:items-center sm:gap-1.5"
            >
              View queue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <Link
            to="/admin/registrations"
            className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg"
          >
            <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition duration-200 group-hover:bg-emerald-600 group-hover:text-white">
                <ClipboardCheck
                  className="h-6 w-6"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-950">
                    Registration review queue
                  </h3>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-current"
                    />
                    Admin action
                  </span>
                </div>

                <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">
                  Review applicant profiles, inspect compliance documents, and
                  approve or reject registration requests.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                  <span>Applicant information</span>
                  <span>Document verification</span>
                  <span>Approval decision</span>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between border-t border-slate-100 pt-4 sm:border-0 sm:pt-0">
                <span className="text-sm font-semibold text-emerald-700 sm:hidden">
                  Open review queue
                </span>

                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition duration-200 group-hover:bg-emerald-50 group-hover:text-emerald-700">
                  <ArrowRight
                    className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </div>
          </Link>
        </section>
      </div>
    </div>
  );
}
