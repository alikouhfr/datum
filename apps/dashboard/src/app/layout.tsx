import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Datum — agency dashboard",
  description: "Datum agency dashboard. Phase 0 placeholder; sign-in lands in Phase 5.",
};

const RootLayout = ({ children }: LayoutProps<"/">) => (
  <html lang="en" dir="ltr" className="h-full antialiased">
    <body className="flex min-h-full flex-col">{children}</body>
  </html>
);

export default RootLayout;
