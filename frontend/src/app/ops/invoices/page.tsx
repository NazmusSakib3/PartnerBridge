"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiFetch, openInvoicePdf } from "@/lib/api";

type Invoice = {
  id: number;
  number: string;
  order_reference: string;
  status: string;
  amount: string;
  pdf_path: string;
  issued_at: string | null;
};

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ results: Invoice[] }>("/api/billing/")
      .then((data) => setInvoices(data.results))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"));
  }, []);

  async function handleDownload(inv: Invoice) {
    try {
      await openInvoicePdf(inv.id, inv.number);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download PDF");
    }
  }

  return (
    <AppShell mode="ops">
      <h1 className="text-2xl font-semibold mb-6">Invoices</h1>
      {error && <p className="text-[var(--danger)] mb-4">{error}</p>}
      <div className="rounded-xl border border-[var(--line)] overflow-hidden bg-[var(--bg-elevated)]">
        <table className="w-full text-sm">
          <thead className="text-left text-[var(--muted)]">
            <tr>
              <th className="px-4 py-2">Number</th>
              <th className="px-4 py-2">Order</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Amount</th>
              <th className="px-4 py-2">PDF</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id} className="border-t border-[var(--line)]">
                <td className="px-4 py-2">{inv.number}</td>
                <td className="px-4 py-2">{inv.order_reference}</td>
                <td className="px-4 py-2 capitalize">{inv.status}</td>
                <td className="px-4 py-2">{inv.amount}</td>
                <td className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      void handleDownload(inv);
                    }}
                    className="text-xs px-2.5 py-1 rounded border border-[var(--line)] text-[var(--accent)] hover:bg-[var(--bg)]"
                  >
                    Download PDF
                  </button>
                </td>
              </tr>
            ))}
            {!invoices.length && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-[var(--muted)]">
                  No invoices yet. Fulfill an order, then click Invoice.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
