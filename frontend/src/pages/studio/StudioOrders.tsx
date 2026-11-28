import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api, { apiError } from "@/lib/api";
import type { Order, OrderStatus } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader } from "@/components/common";
import { formatDate, formatPrice } from "@/lib/format";

const STATUS_STYLE: Record<OrderStatus, string> = {
  PAID: "bg-emerald-100 text-emerald-800",
  PENDING: "bg-amber-100 text-amber-800",
  FAILED: "bg-red-100 text-red-800",
  CANCELLED: "bg-slate-100 text-slate-700",
};

export default function StudioOrders() {
  const [status, setStatus] = useState<OrderStatus | "">("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-orders", status],
    queryFn: async () => (await api.get<Order[]>("/payments/orders", { params: status ? { status } : {} })).data,
  });
  const revenue = (data || []).filter((o) => o.status === "PAID").reduce((sum, o) => sum + o.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Orders"
        description="VNPay payments for paid courses. An order turns PAID only after VNPay confirms it server to server."
        actions={
          <div>
            <label htmlFor="order-status" className="sr-only">
              Filter by status
            </label>
            <select id="order-status" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | "")} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="">All statuses</option>
              <option value="PAID">Paid</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        }
      />
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={apiError(error)} />
      ) : !data?.length ? (
        <EmptyState title="No orders yet" />
      ) : (
        <>
          <p className="text-sm text-slate-600">
            {data.length} orders - paid revenue in this list: <span className="font-semibold text-slate-900">{formatPrice(revenue)}</span>
          </p>
          <div className="card overflow-x-auto !p-0">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 text-slate-500">{formatDate(o.createdAt)}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{o.student.name}</p>
                      <p className="text-slate-500">{o.student.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{o.course.title}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{formatPrice(o.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[o.status]}`}>{o.status}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{o.txnRef}</td>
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
