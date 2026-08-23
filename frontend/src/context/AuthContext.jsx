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

import { setAccessToken, clearAccessToken } from "../services/api.js";

const AuthContext = createContext(null);

function isRegistrationPath(pathname) {
  return (
    pathname === "/register" ||
    pathname === "/register/details" ||
    pathname === "/registration/status"
  );
}

function isPublicAuthPath(pathname) {
  return pathname === "/login" || pathname === "/auth/callback";
}

export function AuthProvider({ children }) {
  const [accessToken, setAccessTokenState] = useState(null);

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const location = useLocation();

  const applySession = useCallback((session) => {
    setAccessTokenState(session.accessToken);
    setAccessToken(session.accessToken);
    setUser(session.user);
  }, []);

  const refreshSession = useCallback(async () => {
    const session = await refreshAccessToken();

    applySession(session);

    return session;
  }, [applySession]);

  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      const { pathname } = location;

      if (isRegistrationPath(pathname) || isPublicAuthPath(pathname)) {
        if (mounted) {
          setLoading(false);
        }

        return;
      }

      try {
        const session = await refreshAccessToken();

        if (!mounted) {
          return;
        }

        applySession(session);
      } catch {
        if (!mounted) {
          return;
        }

        setAccessTokenState(null);
        setUser(null);
        clearAccessToken();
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
  }, [location.pathname, applySession]);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setAccessTokenState(null);
      setUser(null);
      clearAccessToken();
    }
  }, []);

  const isAuthenticated = Boolean(accessToken && user);

  const value = useMemo(
    () => ({
      accessToken,
      user,
      loading,
      isAuthenticated,
      refreshSession,
      logout,
    }),
    [accessToken, user, loading, isAuthenticated, refreshSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
