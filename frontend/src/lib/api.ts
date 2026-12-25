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

/** Message for a failed AI request: quotas and outages are explained, anything else is `fallback` or the API's own text. */
export function aiError(error: unknown, t: (vi: string, en: string) => string, fallback?: string): string {
  const { status, data } = (error as { response?: { status?: number; data?: { code?: string } } })?.response ?? {};
  switch (data?.code) {
    case "AI_VERIFY_EMAIL":
      return t("Bạn đã dùng hết hạn mức AI cho tài khoản chưa xác minh. Hãy mở liên kết trong email để dùng tiếp.", "You have used the AI quota for unverified accounts. Open the link in your email to continue.");
    case "AI_DAILY_QUOTA":
      return t("Bạn đã dùng hết hạn mức AI hôm nay. Hạn mức được làm mới lúc 0 giờ.", "You have used today's AI quota. It resets at midnight (GMT+7).");
    case "AI_SITE_QUOTA":
      return t("Hệ thống AI đã hết hạn mức chung hôm nay. Vui lòng quay lại sau 0 giờ.", "The AI has reached its limit for today. Please come back after midnight (GMT+7).");
  }
  if (status === 429) return t("Bạn đã dùng AI khá nhiều. Vui lòng thử lại sau ít phút.", "You have used the AI a lot. Please try again in a few minutes.");
  if (status === 503) return t("AI đang bận. Vui lòng thử lại.", "The AI is busy. Please try again.");
  return fallback ?? apiError(error);
}

/** Message for the forms that send mail; support@ stays reachable when the form does not work. */
export function mailError(error: unknown, t: (vi: string, en: string) => string): string {
  const status = (error as { response?: { status?: number } })?.response?.status;
  if (status === 429) return t("Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau 15 phút.", "Too many attempts. Please try again in 15 minutes.");
  if (status === 400) return t("Vui lòng kiểm tra lại thông tin đã nhập.", "Please check the information you entered.");
  return t("Chưa gửi được. Vui lòng thử lại sau hoặc viết thư tới support@eduplatform.io.vn.", "Could not send. Please try again later or write to support@eduplatform.io.vn.");
}

export default api;
