import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";

/** Auth.js v5 — GitHub login, env-gated. Demo mode needs no login. */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: process.env.AUTH_GITHUB_ID ? [GitHub] : [],
  trustHost: true,
});
