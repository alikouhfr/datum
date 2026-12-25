import type { UserRole } from "@datum/contracts";
import type { NextAuthConfig } from "next-auth";

// JWT claims the callbacks carry between requests (JWT itself is not augmented — its
// interface comes from @auth/core/jwt behind next-auth/jwt's re-export).
type SessionClaims = {
  userId?: string;
  agencyId?: string | null;
  role?: UserRole;
  agencyName?: string | null;
};

// Edge-safe half of Auth.js: imported by src/proxy.ts, so it must not touch Prisma, bcrypt
// or any Node built-in. src/auth.ts spreads this config and adds the Credentials provider.
export const authConfig = {
  trustHost: process.env.AUTH_TRUST_HOST === "true",
  useSecureCookies: process.env.NODE_ENV === "production",
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    jwt: ({ token, user }) => {
      if (user) {
        const claims = token as unknown as SessionClaims;
        claims.userId = user.id ?? "";
        claims.agencyId = user.agencyId ?? null;
        claims.role = user.role ?? "CLIENT";
        claims.agencyName = user.agencyName ?? null;
      }
      return token;
    },
    session: ({ session, token }) => {
      const claims = token as unknown as SessionClaims;
      session.user.id = claims.userId ?? "";
      session.user.agencyId = claims.agencyId ?? null;
      session.user.role = claims.role ?? "CLIENT";
      session.user.agencyName = claims.agencyName ?? null;
      return session;
    },
  },
} satisfies NextAuthConfig;
