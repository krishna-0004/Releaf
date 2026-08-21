// src/pages/auth/AuthCallback.jsx

import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

import {
  AUTH_ROLES,
  ACCOUNT_STATUS,
  isActiveUserRole,
} from "../../utils/constants.js";

function CallbackLoader() {
  return (
    <main className="min-h-screen bg-slate-50 px-4">
      <div className="flex min-h-screen items-center justify-center">
        <section
          aria-live="polite"
          aria-busy="true"
          className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50">
            <span
              aria-hidden="true"
              className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
            />
          </div>

          <h1 className="mt-5 text-lg font-semibold text-slate-900">
            Completing sign in
          </h1>

          <p className="mt-2 text-sm leading-5 text-slate-600">
            Please wait while we securely establish
            your ReLeaf session.
          </p>
        </section>
      </div>
    </main>
  );
}

export default function AuthCallback() {
  const navigate = useNavigate();

  const {
    loading,
    isAuthenticated,
    user,
  } = useAuth();

  /*
   * Prevent duplicate navigation.
   */
  const handledRef = useRef(false);

  useEffect(() => {
    if (loading) {
      return;
    }

    if (handledRef.current) {
      return;
    }

    handledRef.current = true;

    /*
     * No valid refresh session.
     */
    if (!isAuthenticated || !user) {
      navigate(
        "/login?error=authentication_failed",
        {
          replace: true,
        },
      );

      return;
    }

    /*
     * Admin.
     */
    if (user.role === AUTH_ROLES.ADMIN) {
      navigate(
        "/admin/dashboard",
        {
          replace: true,
        },
      );

      return;
    }

    /*
     * Normal active application user.
     */
    if (
      user.status === ACCOUNT_STATUS.ACTIVE &&
      isActiveUserRole(user.role)
    ) {
      navigate(
        "/dashboard",
        {
          replace: true,
        },
      );

      return;
    }

    /*
     * Pending.
     */
    if (
      user.status === ACCOUNT_STATUS.PENDING
    ) {
      navigate(
        "/login?error=account_pending",
        {
          replace: true,
        },
      );

      return;
    }

    /*
     * Rejected.
     */
    if (
      user.status === ACCOUNT_STATUS.REJECTED
    ) {
      navigate(
        "/register?mode=resubmit",
        {
          replace: true,
        },
      );

      return;
    }

    /*
     * Suspended.
     */
    if (
      user.status === ACCOUNT_STATUS.SUSPENDED
    ) {
      navigate(
        "/login?error=account_suspended",
        {
          replace: true,
        },
      );

      return;
    }

    navigate(
      "/login?error=invalid_account_status",
      {
        replace: true,
      },
    );
  }, [
    loading,
    isAuthenticated,
    user,
    navigate,
  ]);

  return <CallbackLoader />;
}