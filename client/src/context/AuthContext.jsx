import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, TOKEN_KEY } from "../api/api.js";

const AuthContext = createContext(null);
const USER_KEY = "deploylog-user";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem(USER_KEY);
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const result = await apiRequest("/auth/me");
        setUser(result.data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(result.data.user));
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    restoreSession();
  }, []);

  async function authenticate(endpoint, credentials) {
    const result = await apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(credentials),
    });

    localStorage.setItem(TOKEN_KEY, result.data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(result.data.user));
    setUser(result.data.user);
  }

  async function login(credentials) {
    await authenticate("/auth/login", credentials);
  }

  async function register(credentials) {
    await authenticate("/auth/register", credentials);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
