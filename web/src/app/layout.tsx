import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmartRetail Thailand | Data Analytics Dashboard (NTR_Project)",
  description:
    "Interactive omnichannel retail sales & customer behavior analytics dashboard (50,000 transactions, Dual-Reporting, What-So What-Now What).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
