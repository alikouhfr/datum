import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Datum — client",
  description: "Datum client app. Phase 0 placeholder; the design system lands in Phase 1.",
};

const RootLayout = ({ children }: LayoutProps<"/">) => (
  <html lang="en" dir="ltr" className="h-full antialiased">
    <body className="flex min-h-full flex-col">{children}</body>
  </html>
);

export default RootLayout;
