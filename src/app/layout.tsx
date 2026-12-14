import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PactFlow — Interactive Client Proposals Powered by Claude MCP",
  description:
    "Claude writes your proposal via MCP. PactFlow hosts the live client deal room with interactive pricing, add-ons, comments, and e-signature — with zero AI inside.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
