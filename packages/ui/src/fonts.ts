import localFont from "next/font/local";

// Every entry is a literal object: next/font/local pattern-matches this array at
// build time and cannot read computed sources.
export const fontUi = localFont({
  src: [{ path: "../assets/fonts/archivo-latin.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-archivo",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

export const fontData = localFont({
  src: [{ path: "../assets/fonts/azeret-mono-latin.woff2", weight: "400 700", style: "normal" }],
  variable: "--font-azeret",
  display: "swap",
});

export const fontFa = localFont({
  src: [{ path: "../assets/fonts/vazirmatn-arabic.woff2", weight: "400 700", style: "normal" }],
  variable: "--font-vazirmatn",
  display: "swap",
});
