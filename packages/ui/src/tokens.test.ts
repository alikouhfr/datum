import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The contrast claims on the design-system sheet, checked against the token source.
const css = readFileSync(fileURLToPath(new URL("./styles/tokens.css", import.meta.url)), "utf8");
const rootBlock = css.slice(css.indexOf(":root"), css.indexOf("@theme"));

const readToken = (name: string): string => {
  const match = rootBlock.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!match?.[1]) throw new Error(`token --${name} is missing from tokens.css`);
  return match[1];
};

const channel = (value: number): number => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const pair = (fg: string, bg: string) => contrast(readToken(fg), readToken(bg));

describe("token contrast (WCAG 2.1)", () => {
  it("text pairs clear 4.5:1", () => {
    expect(pair("ink", "paper")).toBeGreaterThanOrEqual(4.5);
    expect(pair("ink", "raise")).toBeGreaterThanOrEqual(4.5);
    expect(pair("ink-2", "paper")).toBeGreaterThanOrEqual(4.5);
    expect(pair("ink-3", "paper")).toBeGreaterThanOrEqual(4.5);
    expect(pair("ink-3", "sheet")).toBeGreaterThanOrEqual(4.5);
    expect(pair("accent-ink", "accent")).toBeGreaterThanOrEqual(4.5);
    expect(pair("accent-text", "sheet")).toBeGreaterThanOrEqual(4.5);
    expect(pair("accent-text", "paper")).toBeGreaterThanOrEqual(4.5);
    expect(pair("ok", "paper")).toBeGreaterThanOrEqual(4.5);
    expect(pair("warn", "paper")).toBeGreaterThanOrEqual(4.5);
    expect(pair("danger", "paper")).toBeGreaterThanOrEqual(4.5);
  });

  it("stage text pairs clear 4.5:1", () => {
    expect(pair("stage-text", "stage")).toBeGreaterThanOrEqual(4.5);
    expect(pair("stage-muted", "stage")).toBeGreaterThanOrEqual(4.5);
    expect(pair("stage-accent", "stage")).toBeGreaterThanOrEqual(4.5);
  });

  it("control borders clear 3:1 against the field ground", () => {
    expect(pair("line-strong", "raise")).toBeGreaterThanOrEqual(3);
    expect(pair("line-strong", "paper")).toBeGreaterThanOrEqual(3);
  });

  it("accent is a fill token: dark ink sits on it, accent itself is not a text colour", () => {
    expect(pair("accent", "paper")).toBeLessThan(4.5);
    expect(pair("accent", "sheet")).toBeLessThan(4.5);
  });
});
