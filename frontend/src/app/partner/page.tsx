"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

type Dashboard = {
  organization: { name: string; slug: string } | null;
  stats: { orders_total: number; orders_open: number; invoices_open: number };
  recent_orders: { id: number; reference: string; status: string; total_amount: string }[];
  recent_invoices: { id: number; number: string; status: string; amount: string }[];
};

export default function PartnerDashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Dashboard>("/api/partners/dashboard/")
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"));
  }, []);

  return (
    <AppShell mode="partner">
      <h1 className="text-2xl font-semibold mb-1">Partner portal</h1>
      <p className="text-[var(--muted)] mb-8 text-sm">
        Scoped view of your organization&apos;s orders and invoices.
      </p>
      {error && <p className="text-[var(--danger)] mb-4">{error}</p>}
      {data && (
        <>
          <p className="mb-6 text-sm">
            Organization:{" "}
            <span className="text-[var(--accent)]">{data.organization?.name}</span>
          </p>
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            <Stat label="Orders" value={data.stats.orders_total} />
            <Stat label="Open orders" value={data.stats.orders_open} />
            <Stat label="Open invoices" value={data.stats.invoices_open} />
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <Panel title="Recent orders">
              {data.recent_orders.map((o) => (
                <Row key={o.id} left={o.reference} mid={o.status} right={o.total_amount} />
              ))}
              {!data.recent_orders.length && <Empty />}
            </Panel>
            <Panel title="Recent invoices">
              {data.recent_invoices.map((i) => (
                <Row key={i.id} left={i.number} mid={i.status} right={i.amount} />
              ))}
              {!data.recent_invoices.length && <Empty />}
            </Panel>
          </div>
        </>
      )}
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

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--line)] text-sm text-[var(--muted)]">
        {title}
      </div>
      <div className="divide-y divide-[var(--line)]">{children}</div>
    </section>
  );
}

function Row({ left, mid, right }: { left: string; mid: string; right: string }) {
  return (
    <div className="px-4 py-3 text-sm flex justify-between gap-3">
      <span>{left}</span>
      <span className="capitalize text-[var(--muted)]">{mid}</span>
      <span>{right}</span>
    </div>
  );
}

function Empty() {
  return <p className="px-4 py-6 text-sm text-[var(--muted)]">Nothing here yet.</p>;
}
