import type { Metadata, Viewport } from "next";
import { fontData, fontFa, fontUi } from "@datum/ui/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Datum — agency dashboard", template: "%s · Datum office" },
  description: "Datum agency dashboard.",
  applicationName: "Datum",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: "Datum", statusBarStyle: "black-translucent" },
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#E4E6E1" },
    { media: "(prefers-color-scheme: dark)", color: "#0F120F" },
  ],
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
