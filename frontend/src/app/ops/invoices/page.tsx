"use client";

import { AppShell } from "@/components/AppShell";
import { InvoiceListTable } from "@/components/InvoiceListTable";
import { useInvoiceList } from "@/hooks/useInvoiceList";

export default function InvoicesPage() {
  const { invoices, error, handleDownload } = useInvoiceList();

  return (
    <AppShell mode="ops">
      <h1 className="text-2xl font-semibold mb-6">Invoices</h1>
      <InvoiceListTable
        invoices={invoices}
        error={error}
        emptyMessage="No invoices yet. Fulfill an order, then click Invoice."
        onDownload={handleDownload}
      />
    </AppShell>
  );
}