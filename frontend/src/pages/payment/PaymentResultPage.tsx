import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Order } from "@/lib/types";
import { ErrorBox, Loading } from "@/components/common";
import { formatPrice } from "@/lib/format";

/**
 * VNPay sends the learner back here. The page only shows the order status: the order becomes PAID
 * through the server-to-server IPN, never through these query parameters.
 */
export default function PaymentResultPage() {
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

  if (!txnRef) return <ErrorBox message="Missing payment reference." />;
  if (order.isLoading) return <Loading label="Checking your payment..." />;
  if (order.error || !order.data) return <ErrorBox message={apiError(order.error, "Order not found.")} />;

  const { status, course, amount } = order.data;
  const view =
    status === "PAID"
      ? { Icon: CheckCircle2, color: "text-emerald-600", title: "Payment successful", text: `You now have access to ${course.title}.` }
      : status === "PENDING" && !cancelled
        ? { Icon: Clock, color: "text-amber-600", title: "Waiting for confirmation", text: "VNPay has not confirmed this payment yet. This page updates by itself." }
        : { Icon: XCircle, color: "text-red-600", title: cancelled ? "Payment cancelled" : "Payment failed", text: "You were not charged for this course. You can try again." };

  return (
    <div className="card mx-auto max-w-lg space-y-4 text-center" role="status">
      <view.Icon className={`mx-auto h-12 w-12 ${view.color}`} />
      <h1 className="text-2xl font-extrabold text-slate-900">{view.title}</h1>
      <p className="text-slate-600">{view.text}</p>
      <p className="text-sm text-slate-500">
        {course.title} - {formatPrice(amount)}
      </p>
      {status === "PAID" ? (
        <Link to={`/learn/${course.id}`} className="btn-primary">
          Start learning
        </Link>
      ) : (
        <Link to={`/courses/${course.id}`} className="btn-secondary">
          Back to course
        </Link>
      )}
    </div>
  );
}
