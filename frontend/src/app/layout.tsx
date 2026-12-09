import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PartnerBridge",
  description: "Multi-tenant partner-facing ERP portal",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
