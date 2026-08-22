// src/pages/registration/RegistrationEntry.jsx

import {
  useState,
} from "react";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import RegistrationLayout from "../../components/auth/RegistrationLayout.jsx";
import RoleCard from "../../components/auth/RoleCard.jsx";

import {
  AUTH_ROLES,
} from "../../utils/constants.js";

const REGISTRATION_ROLES = [
  AUTH_ROLES.INDUSTRY,
  AUTH_ROLES.RECYCLER,
  AUTH_ROLES.BUYER,
];

export default function RegistrationEntry() {
  const navigate =
    useNavigate();

  const [searchParams] =
    useSearchParams();

  const mode =
    searchParams.get("mode") ===
    "resubmit"
      ? "resubmit"
      : "register";

  const [
    role,
    setRole,
  ] = useState("");

  function handleContinue() {
    if (!role) {
      return;
    }

    const query =
      new URLSearchParams({
        role,
      });

    if (
      mode === "resubmit"
    ) {
      query.set(
        "mode",
        "resubmit",
      );
    }

    navigate(
      `/register/details?${query.toString()}`,
    );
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
          : "Select the role that best matches your organization. You will provide the required details and document next."
      }
      step={1}
      totalSteps={2}
    >
      <div className="space-y-4">
        {REGISTRATION_ROLES.map(
          (item) => (
            <RoleCard
              key={item}
              role={item}
              selected={
                role === item
              }
              onSelect={
                setRole
              }
            />
          ),
        )}
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={() =>
            navigate("/login")
          }
          className="min-h-11 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          Back to login
        </button>

        <button
          type="button"
          disabled={!role}
          onClick={
            handleContinue
          }
          className="min-h-11 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Continue
        </button>
      </div>
    </RegistrationLayout>
  );
}