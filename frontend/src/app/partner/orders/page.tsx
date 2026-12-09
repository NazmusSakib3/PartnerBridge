"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

type Order = {
  id: number;
  reference: string;
  status: string;
  total_amount: string;
  created_at: string;
};

export default function PartnerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ results: Order[] }>("/api/orders/")
      .then((data) => setOrders(data.results))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"));
  }, []);

  return (
    <AppShell mode="partner">
      <h1 className="text-2xl font-semibold mb-6">My orders</h1>
      {error && <p className="text-[var(--danger)] mb-4">{error}</p>}
      <div className="rounded-xl border border-[var(--line)] overflow-hidden bg-[var(--bg-elevated)]">
        <table className="w-full text-sm">
          <thead className="text-left text-[var(--muted)]">
            <tr>
              <th className="px-4 py-2">Reference</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Total</th>
              <th className="px-4 py-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-t border-[var(--line)]">
                <td className="px-4 py-2">{order.reference}</td>
                <td className="px-4 py-2 capitalize">{order.status}</td>
                <td className="px-4 py-2">{order.total_amount}</td>
                <td className="px-4 py-2 text-[var(--muted)]">
                  {new Date(order.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
            {!orders.length && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-[var(--muted)]">
                  No partner orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
