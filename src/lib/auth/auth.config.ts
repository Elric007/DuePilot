import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.timezone = (user as { timezone?: string }).timezone ?? "UTC";
      }
      if (trigger === "update" && session) {
        if (typeof session.name === "string") token.name = session.name;
        if (typeof session.timezone === "string") token.timezone = session.timezone;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
        session.user.timezone = (token.timezone as string) ?? "UTC";
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
