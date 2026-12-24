// Search inputs accept major units as typed by a person ("8,000,000" or "1250000.50");
// the URL carries minor units as digits so parsePropertyFilters can validate them.
const stripLeadingZeros = (digits: string): string => digits.replace(/^0+(?=\d)/, "");

export const majorToMinorText = (major: string, minorUnits: number): string | null => {
  const cleaned = major.replace(/[\s,_]/g, "");
  if (cleaned === "") return null;
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const [whole = "0", frac = ""] = cleaned.split(".");
  if (frac.length > minorUnits) {
    const head = frac.slice(0, minorUnits);
    const tail = frac.slice(minorUnits);
    if (/[1-9]/.test(tail)) return null; // more precision than the currency allows
    return stripLeadingZeros(`${whole}${head.padEnd(minorUnits, "0")}`);
  }
  return stripLeadingZeros(`${whole}${frac.padEnd(minorUnits, "0")}`);
};

export const minorToMajorText = (minor: string, minorUnits: number): string => {
  if (!/^\d+$/.test(minor)) return "";
  if (minorUnits === 0) return minor;
  const padded = minor.padStart(minorUnits + 1, "0");
  const whole = padded.slice(0, padded.length - minorUnits);
  const frac = padded.slice(padded.length - minorUnits).replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole;
};
