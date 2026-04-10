import type { Session } from "next-auth";

import { auth } from "@/auth";

function isDynamicServerUsageError(error: unknown): error is { digest: string } {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest === "DYNAMIC_SERVER_USAGE"
  );
}

export async function getSessionSafely(): Promise<Session | null> {
  try {
    return await auth();
  } catch (error) {
    if (isDynamicServerUsageError(error)) {
      throw error;
    }

    console.error("Auth session lookup failed.", error);
    return null;
  }
}