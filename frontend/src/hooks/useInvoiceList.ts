"use client";

import { useEffect, useState } from "react";
import { apiFetch, openInvoicePdf } from "@/lib/api";

export type InvoiceListItem = {
  id: number;
  number: string;
  order_reference: string;
  status: string;
  amount: string;
};

export function useInvoiceList() {
  const [invoices, setInvoices] = useState<InvoiceListItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ results: InvoiceListItem[] }>("/api/billing/")
      .then((data) => setInvoices(data.results))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"));
  }, []);

  async function handleDownload(inv: InvoiceListItem) {
    try {
      await openInvoicePdf(inv.id, inv.number);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download PDF");
    }
  }

  return { invoices, error, handleDownload };
}