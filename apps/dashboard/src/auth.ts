import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { createRateLimiter } from "@datum/core";
import type { RateLimiter } from "@datum/core";
import { authConfig } from "./auth.config";
import { getCore } from "./shared/lib/core";

// Login throttle keyed by IP + email identity: five attempts per ten minutes per process.
// Phase 9/edge store can replace it with a shared counter without changing callers.
type LoginLimitStore = typeof globalThis & { __datumLoginLimiter?: RateLimiter };
const loginLimiter = ((globalThis as LoginLimitStore).__datumLoginLimiter ??= createRateLimiter({
  windowMs: 10 * 60_000,
  max: 5,
}));

// Credentials provider runs on Node (Prisma + bcrypt via @datum/core account service);
// proxy.ts never imports this file.
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials, request) => {
        const rawEmail = typeof credentials?.email === "string" ? credentials.email : "";
        const rawPassword = typeof credentials?.password === "string" ? credentials.password : "";
        const email = rawEmail.trim().slice(0, 320);
        const password = rawPassword.slice(0, 200);
        const forwarded = request?.headers?.get("x-forwarded-for") ?? request?.headers?.get("x-real-ip") ?? "local";
        const ip = forwarded.split(",")[0]?.trim() || "local";
        const limitKey = `${ip}:${email.toLowerCase()}`;
        if (loginLimiter.blocked(limitKey)) return null;
        const user = await getCore().account.verifyCredentials(email, password);
        if (!user) {
          loginLimiter.take(limitKey);
          return null;
        }
        loginLimiter.reset(limitKey);
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          agencyId: user.agencyId,
          role: user.role,
          agencyName: user.agencyName,
        };
      },
    }),
  ],
});
