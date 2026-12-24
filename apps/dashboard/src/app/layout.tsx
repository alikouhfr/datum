import type { Metadata } from "next";
import { fontData, fontFa, fontUi } from "@datum/ui/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Datum — agency dashboard", template: "%s · Datum office" },
  description: "Datum agency dashboard.",
};

const RootLayout = ({ children }: LayoutProps<"/">) => (
  <html
    lang="en"
    dir="ltr"
    className={`${fontUi.variable} ${fontData.variable} ${fontFa.variable} h-full antialiased`}
  >
    <body className="min-h-full">{children}</body>
  </html>
);

export default RootLayout;
