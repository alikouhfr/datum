export const initialsOf = (name: string): string => {
  const parts = name.split(/\s+/).filter((part) => part.length > 0);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};
