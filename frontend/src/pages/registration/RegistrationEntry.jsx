import { useMemo, useState } from "react";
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

  const mode =
    searchParams.get("mode") === "resubmit"
      ? "resubmit"
      : "register";

  const [role, setRole] = useState("");

  const heading = useMemo(
    () =>
      mode === "resubmit"
        ? "Resubmit your registration"
        : "Choose your ReLeaf role",
    [mode],
  );

  const description = useMemo(
    () =>
      mode === "resubmit"
        ? "Choose the role associated with your existing ReLeaf registration."
        : "Select the role that best matches your organization. Your registration details will be collected in the next step.",
    [mode],
  );

  function handleContinue() {
    if (!role) {
      return;
    }

    const query = new URLSearchParams({
      role,
    });

    if (mode === "resubmit") {
      query.set("mode", "resubmit");
    }

    /*
     * Step 1 ends at role entry.
     *
     * Step 2 will own the actual registration
     * form and document-upload implementation.
     */
    navigate(`/register/details?${query.toString()}`);
  }

  return (
    <RegistrationLayout
      title={heading}
      description={description}
      step={1}
      totalSteps={2}
    >
      <div className="space-y-4">
        {REGISTRATION_ROLES.map((item) => (
          <RoleCard
            key={item}
            role={item}
            selected={role === item}
            onSelect={setRole}
          />
        ))}
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => navigate("/login")}
          className="min-h-11 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          Back to login
        </button>

        <button
          type="button"
          disabled={!role}
          onClick={handleContinue}
          className="min-h-11 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Continue
        </button>
      </div>
    </RegistrationLayout>
  );
}