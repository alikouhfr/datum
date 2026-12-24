import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

// Pages redirect (307) to /login with callbackUrl; APIs answer 401 so a caller cannot
// tell "no session" from "wrong credentials". Auth.js endpoints pass through.
export const proxy = auth((request) => {
  const { pathname, search } = request.nextUrl;
  const user = request.auth?.user;

  if (pathname.startsWith("/api/auth")) return NextResponse.next();

  if (pathname.startsWith("/api")) {
    if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    return NextResponse.next();
  }

  if (pathname === "/login") {
    if (user) return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }

  if (!user) {
    const login = new URL("/login", request.url);
    login.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
