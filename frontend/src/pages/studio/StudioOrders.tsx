import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api, { apiError } from "@/lib/api";
import type { Order, OrderStatus } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader } from "@/components/common";
import { formatDate, formatPrice } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

const STATUS_STYLE: Record<OrderStatus, string> = {
  PAID: "bg-emerald-100 text-emerald-800",
  PENDING: "bg-amber-100 text-amber-800",
  FAILED: "bg-red-100 text-red-800",
  CANCELLED: "bg-stone-100 text-zinc-700",
};

export default function StudioOrders() {
  const { t } = useLanguage();
  const [status, setStatus] = useState<OrderStatus | "">("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-orders", status],
    queryFn: async () => (await api.get<Order[]>("/payments/orders", { params: status ? { status } : {} })).data,
  });
  const revenue = (data || []).filter((o) => o.status === "PAID").reduce((sum, o) => sum + o.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Quản trị", "Administration")}
        title={t("Đơn hàng", "Orders")}
        description={t("Giao dịch VNPay cho các khóa học trả phí. Đơn hàng chỉ được xác nhận sau khi máy chủ VNPay gửi kết quả về hệ thống.", "VNPay transactions for paid courses. Orders are confirmed only after VNPay sends the result to the server.")}
        actions={
          <div>
            <label htmlFor="order-status" className="sr-only">
              {t("Lọc theo trạng thái", "Filter by status")}
            </label>
            <select id="order-status" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | "")} className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm">
              <option value="">{t("Tất cả trạng thái", "All statuses")}</option>
              <option value="PAID">{t("Đã thanh toán", "Paid")}</option>
              <option value="PENDING">{t("Đang chờ", "Pending")}</option>
              <option value="FAILED">{t("Thất bại", "Failed")}</option>
              <option value="CANCELLED">{t("Đã hủy", "Cancelled")}</option>
            </select>
          </div>
        }
      />
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={apiError(error, t("Không thể tải dữ liệu. Vui lòng thử lại.", "Could not load data. Please try again."))} />
      ) : !data?.length ? (
        <EmptyState title={t("Chưa có đơn hàng", "No orders yet")} />
      ) : (
        <>
          <p className="text-sm text-zinc-600">
            {data.length} {t("đơn hàng - doanh thu đã thanh toán trong danh sách:", "orders - paid revenue in this list:")} <span className="font-semibold text-zinc-900">{formatPrice(revenue)}</span>
          </p>
          <div className="card overflow-x-auto !p-0">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-3">{t("Ngày tạo", "Created")}</th>
                  <th className="px-4 py-3">{t("Học viên", "Student")}</th>
                  <th className="px-4 py-3">{t("Khóa học", "Course")}</th>
                  <th className="px-4 py-3">{t("Số tiền", "Amount")}</th>
                  <th className="px-4 py-3">{t("Trạng thái", "Status")}</th>
                  <th className="px-4 py-3">{t("Mã giao dịch", "Transaction ID")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {data.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 text-zinc-500">{formatDate(o.createdAt)}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-zinc-900">{o.student.name}</p>
                      <p className="text-zinc-500">{o.student.email}</p>
                    </td>
                    <td className="px-4 py-3 text-zinc-700">{o.course.title}</td>
                    <td className="px-4 py-3 font-semibold text-zinc-900">{formatPrice(o.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[o.status]}`}>{({ PAID: t("Đã thanh toán", "Paid"), PENDING: t("Đang chờ", "Pending"), FAILED: t("Thất bại", "Failed"), CANCELLED: t("Đã hủy", "Cancelled") })[o.status]}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-500">{o.txnRef}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
