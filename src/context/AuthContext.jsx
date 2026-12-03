import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../utils/api.js";

const AuthContext = createContext(null);

function readUser(response) {
  return response?.data?.user ?? response?.data?.data?.user ?? response?.data?.data ?? response?.data;
}

function clearSession() {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(sessionStorage.getItem("token")));

  const establishSession = useCallback(async (token) => {
    if (!token) throw new Error("Respons autentikasi tidak menyertakan token.");
    sessionStorage.setItem("token", token);
    try {
      const response = await api.get("/user");
      const authenticatedUser = readUser(response);
      if (!authenticatedUser?.id) throw new Error("Data user tidak ditemukan setelah login.");
      sessionStorage.setItem("user", JSON.stringify(authenticatedUser));
      setUser(authenticatedUser);
      return authenticatedUser;
    } catch (error) {
      clearSession();
      setUser(null);
      throw error;
    }
  }, []);

  useEffect(() => {
    if (!sessionStorage.getItem("token")) {
      setAuthLoading(false);
      return undefined;
    }
    let active = true;
    api.get("/user").then((response) => {
      const authenticatedUser = readUser(response);
      if (!authenticatedUser?.id) throw new Error("Data user tidak ditemukan.");
      if (active) {
        sessionStorage.setItem("user", JSON.stringify(authenticatedUser));
        setUser(authenticatedUser);
      }
    }).catch(() => {
      clearSession();
      if (active) setUser(null);
    }).finally(() => {
      if (active) setAuthLoading(false);
    });
    return () => { active = false; };
  }, []);

  const login = useCallback(async (credentials) => {
    try {
      const response = await api.post("/login", credentials);
      return await establishSession(response.data.token);
    } catch (error) {
      clearSession();
      setUser(null);
      throw error;
    }
  }, [establishSession]);

  const register = useCallback(async (formData) => {
    try {
      const response = await api.post("/register", formData);
      return await establishSession(response.data.token);
    } catch (error) {
      clearSession();
      setUser(null);
      throw error;
    }
  }, [establishSession]);

  const logout = useCallback(async () => {
    try {
      if (sessionStorage.getItem("token")) await api.post("/logout");
    } catch {
      // Tutup sesi lokal meskipun server sedang tidak dapat dijangkau.
    } finally {
      clearSession();
      setUser(null);
    }
  }, []);

  return <AuthContext.Provider value={{ user, authLoading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  return context;
}
