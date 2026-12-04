import axios from "axios";

const api = axios.create({
  baseURL: "http://kjri.chinadb.wefgis.com/api",
  headers: {
    Accept: "application/json",
  },
});

api.interceptors.request.use((config) => {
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
