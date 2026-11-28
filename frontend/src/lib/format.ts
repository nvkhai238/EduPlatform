export function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
}

const vnd = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

/** Prices are whole VND (VNPay only takes VND). */
export function formatPrice(price: number) {
  return price > 0 ? vnd.format(price) : "Free";
}
