"use client";

import { AppShell } from "@/components/AppShell";
import { InvoiceListTable } from "@/components/InvoiceListTable";
import { useInvoiceList } from "@/hooks/useInvoiceList";

export default function PartnerInvoicesPage() {
  const { invoices, error, handleDownload } = useInvoiceList();

  return (
    <AppShell mode="partner">
      <h1 className="text-2xl font-semibold mb-6">My invoices</h1>
      <InvoiceListTable
        invoices={invoices}
        error={error}
        emptyMessage="No invoices yet."
        onDownload={handleDownload}
      />
    </AppShell>
  );
}