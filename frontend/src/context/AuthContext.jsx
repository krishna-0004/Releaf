// src/context/AuthContext.jsx

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useLocation } from "react-router-dom";

import {
  logout as logoutRequest,
  refreshAccessToken,
} from "../services/auth.service.js";

import {
  setAccessToken,
  clearAccessToken,
} from "../services/api.js";

const AuthContext =
  createContext(null);

export function AuthProvider({
  children,
}) {
  const [
    accessToken,
    setAccessTokenState,
  ] = useState(null);

  const [
    user,
    setUser,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const location =
    useLocation();

  /*
   * Restore normal application session.
   */
  const refreshSession =
    useCallback(
      async () => {
        const session =
          await refreshAccessToken();

        setAccessTokenState(
          session.accessToken,
        );

        setAccessToken(
          session.accessToken,
        );

        setUser(
          session.user,
        );

        return session;
      },
      [],
    );

  /*
   * Initial authentication restore.
   *
   * Registration routes use the dedicated
   * registration cookie and therefore must
   * NOT attempt /auth/refresh.
   */
  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      const pathname =
        location.pathname;

      const registrationPath =
        pathname ===
          "/register" ||
        pathname ===
          "/register/details" ||
        pathname ===
          "/registration/status";

      const publicAuthPath =
        pathname ===
          "/login" ||
        pathname ===
          "/auth/callback";

      /*
       * Registration flow does not use
       * normal application authentication.
       */
      if (registrationPath) {
        if (mounted) {
          setLoading(false);
        }

        return;
      }

      /*
       * OAuth callback handles its own
       * session restoration.
       */
      if (publicAuthPath) {
        if (mounted) {
          setLoading(false);
        }

        return;
      }

      try {
        const session =
          await refreshAccessToken();

        if (!mounted) {
          return;
        }

        setAccessTokenState(
          session.accessToken,
        );

        setAccessToken(
          session.accessToken,
        );

        setUser(
          session.user,
        );
      } catch (error) {
        if (!mounted) {
          return;
        }

        setAccessTokenState(null);

        setUser(null);

        clearAccessToken();

        if (
          import.meta.env.DEV
        ) {
          console.error(
            "[ReLeaf Auth] Session restore failed:",
            error,
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, [
    location.pathname,
  ]);

  /*
   * Logout normal application session.
   */
  const logout =
    useCallback(
      async () => {
        try {
          await logoutRequest();
        } finally {
          setAccessTokenState(
            null,
          );

          setUser(null);

          clearAccessToken();
        }
      },
      [],
    );

  const isAuthenticated =
    Boolean(
      accessToken &&
      user,
    );

  const value =
    useMemo(
      () => ({
        accessToken,
        user,
        loading,
        isAuthenticated,
        refreshSession,
        logout,
      }),
      [
        accessToken,
        user,
        loading,
        isAuthenticated,
        refreshSession,
        logout,
      ],
    );

  return (
    <AuthContext.Provider
      value={value}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context =
    useContext(
      AuthContext,
    );

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider.",
    );
  }

  return context;
}