import axios from "axios";

// Use absolute URL to backend directly — avoids Vite proxy issues
// Falls back to relative path (Vite proxy) if VITE_API_URL is set to /api/v1
const API_BASE = (() => {
  const envUrl = import.meta.env.VITE_API_URL;
  // If explicitly set to an absolute URL, use it
  if (envUrl && envUrl.startsWith("http")) return envUrl;
  // Default: direct to backend (works even if Vite proxy is misconfigured)
  return "http://localhost:8080/api/v1";
})();

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  withCredentials: false,
});

// Attach access token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 — try refresh once, then clear and go to login
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    // Never intercept auth endpoints
    if (original?.url?.includes("/auth/")) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem("refresh_token");

      if (refreshToken) {
        try {
          const res = await fetch(`${API_BASE}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh_token: refreshToken }),
          });
          const data = await res.json();
          if (data.success) {
            localStorage.setItem("access_token",  data.data.access_token);
            localStorage.setItem("refresh_token", data.data.refresh_token);
            original.headers.Authorization = `Bearer ${data.data.access_token}`;
            return api(original);
          }
        } catch { /* fall through */ }
      }

      // Refresh failed — clear and redirect
      localStorage.clear();
      window.location.href = "/login";
      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

export default api;
