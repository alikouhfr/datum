import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";

export const CLIENT_SESSION_COOKIE = "datum_client_session";

export type ClientSessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

const secret = (): string => process.env["AUTH_SECRET"] ?? "datum-local-otp-secret";
const TTL_SECONDS = 30 * 24 * 60 * 60;

export const createSessionToken = (user: ClientSessionUser, now = Date.now()): string => {
  const payload = Buffer.from(JSON.stringify({ ...user, exp: now + TTL_SECONDS * 1000 })).toString("base64url");
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
};

export const readSessionToken = (token: string, now = Date.now()): ClientSessionUser | null => {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(createHmac("sha256", secret()).update(payload).digest("base64url"));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<ClientSessionUser> & { exp?: number };
    if (!parsed.id || !parsed.phone || !parsed.exp || parsed.exp <= now) return null;
    return { id: parsed.id, name: parsed.name ?? "", email: parsed.email ?? "", phone: parsed.phone };
  } catch {
    return null;
  }
};

export const sessionCookieOptions = (): {
  httpOnly: boolean;
  sameSite: "lax";
  secure: boolean;
  path: string;
  maxAge: number;
} => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env["NODE_ENV"] === "production",
  path: "/",
  maxAge: TTL_SECONDS,
});

export const getClientSession = cache(async (): Promise<ClientSessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(CLIENT_SESSION_COOKIE)?.value;
  return token ? readSessionToken(token) : null;
});

export const sessionCookieName = CLIENT_SESSION_COOKIE;
