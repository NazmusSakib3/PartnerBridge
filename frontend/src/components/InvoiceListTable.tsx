"use client";

import type { InvoiceListItem } from "@/hooks/useInvoiceList";

type Props = {
  invoices: InvoiceListItem[];
  error: string | null;
  emptyMessage: string;
  onDownload: (invoice: InvoiceListItem) => void | Promise<void>;
};

export function InvoiceListTable({ invoices, error, emptyMessage, onDownload }: Props) {
  return (
    <>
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
                      void onDownload(inv);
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
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}