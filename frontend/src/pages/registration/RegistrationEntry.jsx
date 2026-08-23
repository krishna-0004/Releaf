// src/pages/registration/RegistrationEntry.jsx

import { useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import RegistrationLayout from "../../components/auth/RegistrationLayout.jsx";
import RoleCard from "../../components/auth/RoleCard.jsx";
import { AUTH_ROLES } from "../../utils/constants.js";

const REGISTRATION_ROLES = [
  AUTH_ROLES.INDUSTRY,
  AUTH_ROLES.RECYCLER,
  AUTH_ROLES.BUYER,
];

export default function RegistrationEntry() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [role, setRole] = useState("");

  const mode =
    searchParams.get("mode") === "resubmit" ? "resubmit" : "register";

  function handleContinue() {
    if (!role) return;

    const query = new URLSearchParams({ role });

    if (mode === "resubmit") {
      query.set("mode", "resubmit");
    }

    navigate(`/register/details?${query.toString()}`);
  }

  return (
    <RegistrationLayout
      title={
        mode === "resubmit"
          ? "Resubmit your registration"
          : "Choose your ReLeaf role"
      }
      description={
        mode === "resubmit"
          ? "Choose the role associated with your existing ReLeaf registration."
          : "Select the role that best matches your organization. You’ll provide the required details and document next."
      }
      step={1}
      totalSteps={2}
    >
      <div className="space-y-7">
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
            <ShieldCheck
              className="h-5 w-5"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">
              Choose the role that fits your organization
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Your role determines the information and compliance documents
              required during registration.
            </p>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Choose your ReLeaf role"
          className="grid gap-4"
        >
          {REGISTRATION_ROLES.map((item) => (
            <RoleCard
              key={item}
              role={item}
              selected={role === item}
              onSelect={setRole}
            />
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />

          <span className="whitespace-nowrap">
            {role ? "Role selected" : "Select a role to continue"}
          </span>

          <span className="h-px flex-1 bg-slate-200" />
        </div>
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => navigate("/login")}
          className="min-h-11 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          Back to login
        </button>

        <button
          type="button"
          disabled={!role}
          onClick={handleContinue}
          className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-md hover:shadow-emerald-600/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none"
        >
          Continue
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
      </div>
    </RegistrationLayout>
  );
}
