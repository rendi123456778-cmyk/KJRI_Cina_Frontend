import axios from "axios";

const api = axios.create({
  baseURL: "https://kjrichinabackend-production.up.railway.app/api",
  headers: {
    Accept: "application/json",
  },
});

api.interceptors.request.use((config) => {
  // tempel token sesi otomatis untuk endpoint yang butuh login.
  const token = sessionStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isAuthEndpoint = url.endsWith("/login") || url.endsWith("/register");

    // kalau sesi habis atau akses ditolak, kasih tahu auth context.
    if (status === 401 && !isAuthEndpoint) {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    } else if (status === 403) {
      window.dispatchEvent(
        new CustomEvent("auth:forbidden", {
          detail: {
            message:
              error.response?.data?.message ||
              "Anda tidak memiliki izin untuk mengakses fitur ini.",
          },
        }),
      );
    }

    return Promise.reject(error);
  },
);

export default api;
