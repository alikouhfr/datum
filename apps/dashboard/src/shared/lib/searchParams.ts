export type SearchParamMap = Record<string, string | string[] | undefined>;

// First value of a Next searchParams entry (or undefined), used by pages that prefill forms.
export const pickSearchParam = (params: SearchParamMap, key: string): string | undefined => {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
};
