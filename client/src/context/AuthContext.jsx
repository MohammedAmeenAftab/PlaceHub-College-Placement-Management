import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import api from "../services/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  const apply = useCallback((payload) => {
    setUser(payload?.user || null);
    setStudent(payload?.student || null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      apply(data.data);
    } catch {
      apply(null);
    } finally {
      setLoading(false);
    }
  }, [apply]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // If the session expires mid-use, drop the user so ProtectedRoute sends them to login
  useEffect(() => {
    const id = api.interceptors.response.use(
      (r) => r,
      (err) => {
        if (err.response?.status === 401 && !err.config?.url?.startsWith("/auth/")) apply(null);
        return Promise.reject(err);
      }
    );
    return () => api.interceptors.response.eject(id);
  }, [apply]);

  const login = async (credentials) => {
    const { data } = await api.post("/auth/login", credentials);
    apply(data.data);
    return data.data.user;
  };

  const register = async (form) => {
    const { data } = await api.post("/auth/register", form);
    apply(data.data);
    return data.data.user;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      apply(null);
    }
  };

  const value = useMemo(
    () => ({ user, student, loading, login, register, logout, refresh }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, student, loading]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
