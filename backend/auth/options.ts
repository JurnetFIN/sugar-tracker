import type { NextAuthOptions } from "next-auth";
import Google from "next-auth/providers/google";
import { database } from "../database/client";
import { createAdapter } from "./adapter";
export const authOptions: NextAuthOptions = {
  adapter: createAdapter(database),
  providers: [Google({ clientId: process.env.GOOGLE_CLIENT_ID || "unconfigured", clientSecret: process.env.GOOGLE_CLIENT_SECRET || "unconfigured" })],
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "database", maxAge: 7 * 24 * 60 * 60, updateAge: 24 * 60 * 60 },
  pages: { signIn: "/", error: "/" },
  callbacks: {
    async signIn({ account, profile }) {
      const secret = process.env.NEXTAUTH_SECRET;
      return !!secret && secret.length >= 32 && !secret.startsWith("REPLACE") && account?.provider === "google"
        && (profile as { email_verified?: boolean } | undefined)?.email_verified === true;
    },
    async session({ session, user }) { session.user.id = user.id; return session; },
  },
  logger: { error(code) { console.error(`Authentication error: ${code}`); },
    warn(code) { console.warn(`Authentication warning: ${code}`); }, debug() {} },
};
