"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

type Product = { id: number; sku: string; name: string; stock?: { quantity_on_hand: number } };
type Order = { id: number; reference: string; status: string; total_amount: string };
type Invoice = { id: number; number: string; status: string; amount: string };

export default function OpsOverviewPage() {
  const [products, setProducts] = useState(0);
  const [orders, setOrders] = useState(0);
  const [invoices, setInvoices] = useState(0);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [p, o, i] = await Promise.all([
          apiFetch<{ count: number; results: Product[] }>("/api/catalog/products/"),
          apiFetch<{ count: number; results: Order[] }>("/api/orders/"),
          apiFetch<{ count: number; results: Invoice[] }>("/api/billing/"),
        ]);
        setProducts(p.count);
        setOrders(o.count);
        setInvoices(i.count);
        setRecentOrders(o.results.slice(0, 5));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load");
      }
    }
    void load();
  }, []);

  return (
    <AppShell mode="ops">
      <h1 className="text-2xl font-semibold mb-1">Internal ops console</h1>
      <p className="text-[var(--muted)] mb-8 text-sm">
        Manage catalog, order lifecycle, and partner invoices.
      </p>
      {error && <p className="text-[var(--danger)] mb-4">{error}</p>}
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <Stat label="Products" value={products} />
        <Stat label="Orders" value={orders} />
        <Stat label="Invoices" value={invoices} />
      </div>
      <section className="rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--line)] text-sm text-[var(--muted)]">
          Recent orders
        </div>
        <table className="w-full text-sm">
          <thead className="text-left text-[var(--muted)]">
            <tr>
              <th className="px-4 py-2 font-medium">Reference</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {recentOrders.map((order) => (
              <tr key={order.id} className="border-t border-[var(--line)]">
                <td className="px-4 py-2">{order.reference}</td>
                <td className="px-4 py-2 capitalize">{order.status}</td>
                <td className="px-4 py-2">{order.total_amount}</td>
              </tr>
            ))}
            {!recentOrders.length && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-[var(--muted)]">
                  No orders yet — create one from the Orders page.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] p-4">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="text-3xl font-semibold mt-1">{value}</p>
    </div>
  );
}
