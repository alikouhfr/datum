export const mapClass = (...values: Array<string | false | null | undefined>): string =>
  values.filter(Boolean).join(" ");
