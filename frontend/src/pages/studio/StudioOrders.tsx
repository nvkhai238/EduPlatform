import { Link } from "react-router-dom";
import StudioTable from "./StudioTable";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api, { apiError } from "@/lib/api";
import type { Order, OrderStatus } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader } from "@/components/common";
import { formatDate, formatPrice } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

const STATUS_STYLE: Record<OrderStatus, string> = {
  PAID: "bg-olive-100 text-olive-700",
  PENDING: "bg-accent-100 text-accent-700",
  FAILED: "bg-danger-100 text-danger-700",
  CANCELLED: "bg-paper-100 text-ink-700",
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
            <select id="order-status" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | "")} className="input">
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
        <EmptyState title={t("Chưa có đơn hàng", "No orders yet")}>
          {status ? <button className="btn-secondary" onClick={() => setStatus("")}>{t("Tất cả trạng thái", "All statuses")}</button> : <Link to="/studio" className="btn-secondary">{t("Tổng quan", "Overview")}</Link>}
        </EmptyState>
      ) : (
        <>
          <p className="border-l-[3px] border-accent-500 bg-paper-100 px-4 py-3 text-sm tabular-nums text-ink-600">
            {data.length} {t("đơn hàng - doanh thu đã thanh toán trong danh sách:", "orders - paid revenue in this list:")} <span className="font-semibold text-ink-900">{formatPrice(revenue)}</span>
          </p>
          <StudioTable title={t("Đơn hàng", "Orders")} columns={[t("Ngày tạo", "Created"), t("Học viên", "Student"), t("Khóa học", "Course"), t("Số tiền", "Amount"), t("Trạng thái", "Status"), t("Mã giao dịch", "Transaction ID")]}>
            {data.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 text-ink-500">{formatDate(o.createdAt)}</td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-ink-900">{o.student.name}</p>
                  <p className="text-ink-500">{o.student.email}</p>
                </td>
                <td className="px-4 py-3 text-ink-700">{o.course.title}</td>
                <td className="px-4 py-3 font-semibold text-ink-900">{formatPrice(o.amount)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full tracking-wide [font-variant-caps:all-small-caps] px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[o.status]}`}>{({ PAID: t("Đã thanh toán", "Paid"), PENDING: t("Đang chờ", "Pending"), FAILED: t("Thất bại", "Failed"), CANCELLED: t("Đã hủy", "Cancelled") })[o.status]}</span>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-ink-500">{o.txnRef}</td>
              </tr>
            ))}
          </StudioTable>
        </>
      )}
    </div>
  );
}
