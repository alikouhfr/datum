import type { Metadata } from "next";
import { fontData, fontFa, fontUi } from "@datum/ui/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env["NEXT_PUBLIC_SITE_URL"] ?? "http://localhost:3100"),
  title: { default: "Datum — measured property", template: "%s · Datum" },
  description: "Datum client app: measured listings, a model you can cut by floor, and the pin at the entrance.",
};

const RootLayout = ({ children }: LayoutProps<"/">) => (
  <html
    lang="en"
    dir="ltr"
    className={`${fontUi.variable} ${fontData.variable} ${fontFa.variable} h-full antialiased`}
  >
    <body className="flex min-h-full flex-col">{children}</body>
  </html>
);

export default RootLayout;
