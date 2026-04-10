import type { Session } from "next-auth";

import { db } from "@/lib/db";
import { getSessionSafely } from "@/lib/auth-session";

export async function getCurrentUser(session?: Session | null) {
  const resolvedSession = session === undefined ? await getSessionSafely() : session;
  const userEmail = resolvedSession?.user?.email;

  if (!userEmail) {
    return null;
  }

  return db.user.findUnique({
    where: { email: userEmail },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
    },
  });
}