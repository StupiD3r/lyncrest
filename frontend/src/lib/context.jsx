/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';

// Where the API lives:
// - VITE_API_URL if set (e.g. an API hosted elsewhere)
// - production build (Vercel): same site, under /api
// - local dev: the backend on port 4000 of the same host, so phones on
//   the same Wi-Fi reach the PC too
export const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? '/api'
    : `${window.location.protocol}//${window.location.hostname}:4000/api`);

// ----- Theme (light / dark) -----
const ThemeContext = createContext(null);

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      return localStorage.getItem('theme') || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0c1420' : '#f6f4ef');
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* storage unavailable */
    }
  }, [theme]);

  const setTheme = (t) => setThemeState(t === 'light' ? 'light' : 'dark');
  const toggleTheme = () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>
  );
}

// ----- Auth -----
const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('auth');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const login = (data) => {
    setUser(data);
    localStorage.setItem('auth', JSON.stringify(data));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('auth');
  };

  // Merge changes into the signed-in user's profile (e.g. a new picture)
  const updateUser = (patch) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, user: { ...prev.user, ...patch } };
      try {
        localStorage.setItem('auth', JSON.stringify(next));
      } catch {
        /* storage full: keep it in memory only */
      }
      return next;
    });
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>{children}</AuthContext.Provider>
  );
}

// Axios instance that sends the token and signs the user out when the
// server says the session is no longer valid (expired token, deleted account).
export function useApi() {
  const { user, logout } = useAuth();
  const token = user?.token;

  return useMemo(() => {
    const instance = axios.create({ baseURL: API_BASE });
    instance.interceptors.request.use((config) => {
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });
    instance.interceptors.response.use(
      (res) => res,
      (err) => {
        if (token && err.response?.status === 401) logout();
        return Promise.reject(err);
      }
    );
    return instance;
    // logout identity changes every render; token is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
}
