// Auth.js puts callbackUrl on /login redirects; older links may use from. Only a same-origin
// relative path is accepted — echoing a raw parameter into navigation would be an open redirect.
export const safeTarget = (candidate?: string | null): string => {
  if (!candidate) return "/";
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.startsWith("/\\")) return "/";
  if (candidate === "/login" || candidate.startsWith("/login?")) return "/";
  return candidate;
};
