import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Order } from "@/lib/types";
import { Loading } from "@/components/common";
import { formatPrice } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

/**
 * VNPay sends the learner back here. The page only shows the order status: the order becomes PAID
 * through the server-to-server IPN, never through these query parameters.
 */
export default function PaymentResultPage() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const txnRef = params.get("vnp_TxnRef") || "";
  const cancelled = params.get("vnp_ResponseCode") === "24";

  const order = useQuery({
    queryKey: ["order", txnRef],
    queryFn: async () => (await api.get<Order>(`/payments/orders/${txnRef}`)).data,
    enabled: Boolean(txnRef),
    // The IPN can arrive a little after the redirect; poll for up to about a minute.
    refetchInterval: (q) => (q.state.data?.status === "PENDING" && q.state.dataUpdateCount < 30 ? 2000 : false),
  });

  if (txnRef && order.isLoading) return <Loading label={t("Đang kiểm tra thanh toán...", "Checking payment...")} />;
  if (!txnRef || order.error || !order.data) {
    return (
      <section className="result-card">
        <div className="ornament" aria-hidden="true" />
        <h1>{t("Kết quả thanh toán", "Payment result")}</h1>
        <p role="alert" className="text-danger-700">{!txnRef ? t("Thiếu mã giao dịch thanh toán.", "Missing payment transaction reference.") : apiError(order.error, t("Không tìm thấy đơn hàng.", "Order not found."))}</p>
        <Link to="/courses" className="btn-secondary">{t("Khám phá khóa học", "Explore courses")}</Link>
      </section>
    );
  }

  const { status, course, amount } = order.data;
  const view =
    status === "PAID"
      ? { Icon: CheckCircle2, color: "text-olive-700", title: t("Thanh toán thành công", "Payment successful"), text: t(`Bạn đã có thể truy cập khóa học ${course.title}.`, `You can now access ${course.title}.`) }
      : status === "PENDING" && !cancelled
        ? { Icon: Clock, color: "text-accent-700", title: t("Đang chờ xác nhận", "Awaiting confirmation"), text: t("VNPay chưa xác nhận giao dịch. Trang sẽ tự động cập nhật.", "VNPay has not confirmed the transaction yet. This page will update automatically.") }
        : { Icon: XCircle, color: "text-danger-700", title: cancelled ? t("Đã hủy thanh toán", "Payment cancelled") : t("Thanh toán thất bại", "Payment failed"), text: t("Bạn chưa bị trừ tiền. Bạn có thể thử lại.", "You have not been charged. You can try again.") };

  return (
    <div className="result-card" role="status">
      <div className="ornament" aria-hidden="true" />
      <view.Icon className={`mx-auto ${view.color}`} />
      <h1 className="font-display">{view.title}</h1>
      <p className="text-ink-600">{view.text}</p>
      <p className="border-y border-paper-300 py-3 text-sm tabular-nums text-ink-600">
          {course.title} · {formatPrice(amount)}
      </p>
      {status === "PAID" ? (
        <Link to={`/learn/${course.id}`} className="btn-primary">
          {t("Bắt đầu học", "Start learning")}
        </Link>
      ) : (
        <Link to={`/courses/${course.id}`} className="btn-secondary">
          {t("Quay lại khóa học", "Back to course")}
        </Link>
      )}
    </div>
  );
}
