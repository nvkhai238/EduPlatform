import axios from "axios";
import { clearAuth, getToken } from "./auth";

// Empty base means same origin: Vite proxies /api to the backend in development.
const API_URL = import.meta.env.VITE_API_URL || "";

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// An expired or revoked token logs the user out instead of leaving the UI half-authenticated.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && getToken() && !error.config?.url?.startsWith("/auth/")) {
      clearAuth();
    }
    return Promise.reject(error);
  },
);

/** Human-readable message from an API error. */
export function apiError(error: unknown, fallback = "Something went wrong. Please try again."): string {
  const data = (error as { response?: { data?: { message?: string; errors?: { path: string; message: string }[] } } })?.response?.data;
  if (data?.errors?.length) {
    return data.errors.map((e) => (e.path ? `${e.path}: ${e.message}` : e.message)).join(", ");
  }
  return data?.message || fallback;
}

export default api;
