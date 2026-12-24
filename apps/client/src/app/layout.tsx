import type { Metadata } from "next";
import { fontData, fontFa, fontUi } from "@datum/ui/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Datum — client", template: "%s · Datum" },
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
