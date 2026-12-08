import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { TOKEN_KEY } from '../services/api.js';

const USER_KEY = 'medislot_user';

/** Decodes a JWT payload (no verification – the server verifies). Returns null if malformed. */
function decodeToken(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

/** A token is usable only if it decodes and its exp (seconds) is still in the future. */
export function isTokenValid(token) {
  const payload = token && decodeToken(token);
  return Boolean(payload?.exp && payload.exp * 1000 > Date.now());
}

function readStoredSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    if (token && user && isTokenValid(token)) return { token, user };
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* storage unavailable */
  }
  return { token: null, user: null };
}

const AuthContext = createContext(null);

/**
 * Global authentication state: { user, token, role, login(), logout() }.
 * The session is persisted in localStorage so a page refresh keeps the user logged in
 * (until the 1-hour JWT expires).
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);

  const login = useCallback((token, user) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      /* ignore – state still works in memory */
    }
    setSession({ token, user });
  }, []);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      /* ignore */
    }
    setSession({ token: null, user: null });
  }, []);

  const value = useMemo(
    () => ({
      user: session.user,
      token: session.token,
      role: session.user?.role ?? null,
      login,
      logout,
    }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export default AuthContext;
