"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

type Org = { id: number; name: string; org_type: string; slug: string };
type Product = { id: number; sku: string; name: string; unit_price: string };
type Order = {
  id: number;
  reference: string;
  status: string;
  total_amount: string;
  partner_organization: number;
};

type OrdersPageData = {
  orders: Order[];
  partners: Org[];
  internal: Org[];
  products: Product[];
};

function nextReference() {
  return `ORD-${Date.now().toString().slice(-6)}`;
}

export default function OrdersPage() {
  const [data, setData] = useState<OrdersPageData | null>(null);
  const [partnerId, setPartnerId] = useState<number | "">("");
  const [orgId, setOrgId] = useState<number | "">("");
  const [productId, setProductId] = useState<number | "">("");
  const [qty, setQty] = useState(1);
  const [reference, setReference] = useState("ORD-NEW");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function loadPage(): Promise<OrdersPageData> {
    const [o, orgs, p] = await Promise.all([
      apiFetch<{ results: Order[] }>("/api/orders/"),
      apiFetch<{ results: Org[] }>("/api/accounts/organizations/"),
      apiFetch<{ results: Product[] }>("/api/catalog/products/"),
    ]);
    return {
      orders: o.results,
      partners: orgs.results.filter((x) => x.org_type === "partner"),
      internal: orgs.results.filter((x) => x.org_type === "internal"),
      products: p.results,
    };
  }

  useEffect(() => {
    let cancelled = false;
    loadPage()
      .then((next) => {
        if (cancelled) return;
        setData(next);
        setPartnerId((current) => current || next.partners[0]?.id || "");
        setOrgId((current) => current || next.internal[0]?.id || "");
        setProductId((current) => current || next.products[0]?.id || "");
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!partnerId || !orgId || !productId) return;
    setError(null);
    setMessage(null);
    try {
      await apiFetch("/api/orders/", {
        method: "POST",
        body: JSON.stringify({
          organization: orgId,
          partner_organization: partnerId,
          reference,
          notes: "",
          lines: [{ product: productId, quantity: qty }],
        }),
      });
      setReference(nextReference());
      setMessage("Draft order created");
      const next = await loadPage();
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    }
  }

  async function transition(id: number, action: "confirm" | "fulfill") {
    setError(null);
    setMessage(null);
    try {
      await apiFetch(`/api/orders/${id}/${action}/`, { method: "POST" });
      setMessage(`Order ${action}ed`);
      const next = await loadPage();
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  }

  async function invoice(orderId: number) {
    setError(null);
    setMessage(null);
    try {
      await apiFetch(`/api/billing/from-order/${orderId}/`, { method: "POST" });
      setMessage("Invoice queued (Celery PDF + email)");
      const next = await loadPage();
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invoice failed");
    }
  }

  const orders = data?.orders ?? [];
  const partners = data?.partners ?? [];
  const internal = data?.internal ?? [];
  const products = data?.products ?? [];

  return (
    <AppShell mode="ops">
      <h1 className="text-2xl font-semibold mb-6">Orders</h1>
      {error && <p className="text-[var(--danger)] mb-3">{error}</p>}
      {message && <p className="text-[var(--accent)] mb-3">{message}</p>}

      <form
        onSubmit={onCreate}
        className="mb-8 grid sm:grid-cols-6 gap-3 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] p-4"
      >
        <input
          className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          required
        />
        <select
          className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2"
          value={orgId}
          onChange={(e) => setOrgId(Number(e.target.value))}
        >
          {internal.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <select
          className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2"
          value={partnerId}
          onChange={(e) => setPartnerId(Number(e.target.value))}
        >
          {partners.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <select
          className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2"
          value={productId}
          onChange={(e) => setProductId(Number(e.target.value))}
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.sku}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2"
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
        />
        <button
          type="submit"
          className="rounded-lg bg-[var(--accent)] px-3 py-2 font-medium hover:bg-[var(--accent-strong)]"
        >
          Create draft
        </button>
      </form>

      <div className="rounded-xl border border-[var(--line)] overflow-hidden bg-[var(--bg-elevated)]">
        <table className="w-full text-sm">
          <thead className="text-left text-[var(--muted)]">
            <tr>
              <th className="px-4 py-2">Reference</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Total</th>
              <th className="px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-t border-[var(--line)]">
                <td className="px-4 py-2">{order.reference}</td>
                <td className="px-4 py-2 capitalize">{order.status}</td>
                <td className="px-4 py-2">{order.total_amount}</td>
                <td className="px-4 py-2 space-x-2">
                  {order.status === "draft" && (
                    <button
                      className="rounded border border-[var(--line)] px-2 py-1 hover:bg-[var(--bg-soft)]"
                      onClick={() => transition(order.id, "confirm")}
                    >
                      Confirm
                    </button>
                  )}
                  {order.status === "confirmed" && (
                    <button
                      className="rounded border border-[var(--line)] px-2 py-1 hover:bg-[var(--bg-soft)]"
                      onClick={() => transition(order.id, "fulfill")}
                    >
                      Fulfill
                    </button>
                  )}
                  {order.status === "fulfilled" && (
                    <button
                      className="rounded border border-[var(--line)] px-2 py-1 hover:bg-[var(--bg-soft)]"
                      onClick={() => invoice(order.id)}
                    >
                      Invoice
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
