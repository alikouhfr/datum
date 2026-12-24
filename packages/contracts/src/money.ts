// Money is stored as integer minor units plus a currency label (see the schema).
// Toman has minorUnits 0; dirham, lira and dollar have 2. Formatters never guess: the
// caller passes the market config. This module is React-free so server services and
// the later Java adapter share the same rules.

export type MoneyInput = {
  amount: bigint | number;
  minorUnits?: number;
  locale?: string;
  label?: string;
  compact?: boolean;
};

export const formatMoney = ({
  amount,
  minorUnits = 0,
  locale = "en-US",
  label,
  compact = false,
}: MoneyInput): string => {
  const minor = typeof amount === "bigint" ? Number(amount) : amount;
  if (!Number.isFinite(minor)) return "—";

  const major = minor / 10 ** minorUnits;

  if (compact) {
    const abs = Math.abs(major);
    const [unit, suffix] = abs >= 1_000_000_000 ? [1_000_000_000, "B"] : abs >= 1_000_000 ? [1_000_000, "M"] : [1, ""];
    if (unit > 1) {
      const scaled = major / unit;
      const digits = minorUnits > 0 || !Number.isInteger(scaled) ? 1 : 0;
      const formatted = new Intl.NumberFormat(locale, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(scaled);
      return `${formatted} ${suffix}`;
    }
  }

  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: minorUnits,
    maximumFractionDigits: minorUnits,
  }).format(major);

  return label ? `${formatted} ${label}` : formatted;
};
