// src/context/AuthContext.jsx

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  setUnauthorizedRefreshHandler,
} from "../services/api.js";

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
  const hasSessionRef = useRef(false);

  const applySession = useCallback((session) => {
    hasSessionRef.current = true;
    setAccessTokenState(session.accessToken);
    setAccessToken(session.accessToken);
    setUser(session.user);
  }, []);

  const clearSessionState = useCallback(() => {
    hasSessionRef.current = false;
    setAccessTokenState(null);
    setUser(null);
    clearAccessToken();
  }, []);

  const refreshSession = useCallback(async () => {
    const session = await refreshAccessToken();
    applySession(session);
    return session;
  }, [applySession]);

  useEffect(() => {
    setUnauthorizedRefreshHandler(async () => {
      try {
        const session = await refreshSession();
        return session.accessToken;
      } catch (err) {
        clearSessionState();
        throw err;
      }
    });

    return () => {
      setUnauthorizedRefreshHandler(null);
    };
  }, [refreshSession, clearSessionState]);

  useEffect(() => {
    let mounted = true;
    const pathname = location.pathname;

    if (
      isRegistrationPath(pathname) ||
      isPublicAuthPath(pathname) ||
      hasSessionRef.current
    ) {
      const timer = setTimeout(() => {
        if (mounted) {
          setLoading(false);
        }
      }, 0);
      return () => {
        mounted = false;
        clearTimeout(timer);
      };
    }

    async function initializeAuth() {
      try {
        const session = await refreshAccessToken();
        if (!mounted) return;
        applySession(session);
      } catch {
        if (!mounted) return;
        clearSessionState();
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
  }, [location.pathname, applySession, clearSessionState]);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      clearSessionState();
    }
  }, [clearSessionState]);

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
