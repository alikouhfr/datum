import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { getCore } from "./shared/lib/core";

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
      authorize: async (credentials) => {
        const email = typeof credentials?.email === "string" ? credentials.email : "";
        const password = typeof credentials?.password === "string" ? credentials.password : "";
        const user = await getCore().account.verifyCredentials(email, password);
        if (!user) return null;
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
