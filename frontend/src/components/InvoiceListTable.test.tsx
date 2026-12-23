import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InvoiceListTable } from "@/components/InvoiceListTable";

const sampleInvoice = {
  id: 1,
  number: "INV-001",
  order_reference: "ORD-001",
  status: "issued",
  amount: "39.98",
};

describe("InvoiceListTable", () => {
  it("shows the empty state message when there are no invoices", () => {
    render(
      <InvoiceListTable
        invoices={[]}
        error={null}
        emptyMessage="No invoices yet."
        onDownload={vi.fn()}
      />,
    );

    expect(screen.getByText("No invoices yet.")).toBeInTheDocument();
  });

  it("calls onDownload when PDF is clicked", async () => {
    const user = userEvent.setup();
    const onDownload = vi.fn();

    render(
      <InvoiceListTable
        invoices={[sampleInvoice]}
        error={null}
        emptyMessage="No invoices yet."
        onDownload={onDownload}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Download PDF" }));

    expect(onDownload).toHaveBeenCalledWith(sampleInvoice);
  });
});