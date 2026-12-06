import type { Language } from "@/lib/i18n";

function getLanguage(): Language {
  try {
    return localStorage.getItem("eduplatform-lang") === "en" ? "en" : "vi";
  } catch {
    return "vi";
  }
}

export function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleDateString(getLanguage() === "vi" ? "vi-VN" : "en-US", { year: "numeric", month: "short", day: "numeric" }) : "";
}

const vnd = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

/** Prices are whole VND (VNPay only takes VND). */
export function formatPrice(price: number) {
  return price > 0 ? vnd.format(price) : getLanguage() === "vi" ? "Miễn phí" : "Free";
}
