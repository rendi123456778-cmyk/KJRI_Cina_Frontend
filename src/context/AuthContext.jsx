import {
  useCallback,
  useEffect,
  useState,
} from "react";
import api from "../utils/api.js";
import { queryClient } from "../utils/queryClient.js";
import { AuthContext } from "./AuthContextValue.js";

function readUser(response) {
  return (
    response?.data?.user ??
    response?.data?.data?.user ??
    response?.data?.data ??
    response?.data
  );
}

function clearSession() {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() =>
    Boolean(sessionStorage.getItem("token")),
  );
  const [authNoticeKey, setAuthNoticeKey] = useState("");

  // simpan token lalu minta ulang user dari api supaya role datang dari server.
  const establishSession = useCallback(async (token) => {
    if (!token) throw new Error("Respons autentikasi tidak menyertakan token.");
    sessionStorage.setItem("token", token);
    try {
      const response = await api.get("/user");
      const authenticatedUser = readUser(response);
      if (!authenticatedUser?.id)
        throw new Error("Data user tidak ditemukan setelah login.");
      queryClient.clear();
      sessionStorage.setItem("user", JSON.stringify(authenticatedUser));
      setAuthNoticeKey("");
      setUser(authenticatedUser);
      return authenticatedUser;
    } catch (error) {
      clearSession();
      queryClient.clear();
      setUser(null);
      throw error;
    }
  }, []);

  // tangani token kedaluwarsa dan akses yang ditolak dari satu tempat.
  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
      queryClient.clear();
      setUser(null);
      setAuthNoticeKey("auth.sessionExpired");
    };
    const handleForbidden = () => {
      setAuthNoticeKey("feedback.forbidden");
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    window.addEventListener("auth:forbidden", handleForbidden);
    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
      window.removeEventListener("auth:forbidden", handleForbidden);
    };
  }, []);

  useEffect(() => {
    if (!sessionStorage.getItem("token")) {
      return undefined;
    }
    let active = true;
    api
      .get("/user")
      .then((response) => {
        const authenticatedUser = readUser(response);
        if (!authenticatedUser?.id)
          throw new Error("Data user tidak ditemukan.");
        if (active) {
          sessionStorage.setItem("user", JSON.stringify(authenticatedUser));
          setUser(authenticatedUser);
        }
      })
      .catch(() => {
        clearSession();
        queryClient.clear();
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // login, daftar, dan logout mengatur sesi sekaligus membersihkan cache lama.
  const login = useCallback(
    async (credentials) => {
      try {
        setAuthNoticeKey("");
        const response = await api.post("/login", credentials);
        return await establishSession(response.data.token);
      } catch (error) {
        clearSession();
        setUser(null);
        throw error;
      }
    },
    [establishSession],
  );

  const register = useCallback(
    async (formData) => {
      try {
        setAuthNoticeKey("");
        const response = await api.post("/register", formData);
        return await establishSession(response.data.token);
      } catch (error) {
        clearSession();
        setUser(null);
        throw error;
      }
    },
    [establishSession],
  );

  const logout = useCallback(async () => {
    try {
      if (sessionStorage.getItem("token")) await api.post("/logout");
    } catch {
      // tutup sesi di browser meski server sedang gak bisa dijangkau.
    } finally {
      clearSession();
      queryClient.clear();
      setAuthNoticeKey("");
      setUser(null);
    }
  }, []);

  const clearAuthNotice = useCallback(() => setAuthNoticeKey(""), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        authNoticeKey,
        clearAuthNotice,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
