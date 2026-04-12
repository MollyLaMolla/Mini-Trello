export type ProjectRealtimeEvent = {
  projectSlug: string;
  type: "board.updated";
  triggeredAt: string;
};

export type ProjectPresenceMember = {
  userId: string;
  name: string | null;
  email: string;
  image: string | null;
  connectionCount: number;
};

export type ProjectPresenceState = {
  projectSlug: string;
  members: ProjectPresenceMember[];
};

function normalizeEnvValue(value: string | undefined) {
  return value?.trim().replace(/^['\"]|['\"]$/g, "") || "";
}

function getRealtimeServerUrl() {
  const configuredUrl = normalizeEnvValue(process.env.REALTIME_SERVER_URL);

  if (configuredUrl) {
    return configuredUrl.replace(/\/$/, "");
  }

  if (process.env.NODE_ENV === "production") {
    return null;
  }

  const port = process.env.REALTIME_PORT?.trim() || "3002";
  return `http://127.0.0.1:${port}`;
}

export async function emitProjectRealtimeEvent(event: ProjectRealtimeEvent) {
  const realtimeServerUrl = getRealtimeServerUrl();

  if (!realtimeServerUrl) {
    return;
  }

  const internalSecret = normalizeEnvValue(process.env.REALTIME_INTERNAL_SECRET)
    || normalizeEnvValue(process.env.AUTH_SECRET)
    || "mini-trello-dev-secret";

  try {
    const response = await fetch(`${realtimeServerUrl}/emit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${internalSecret}`,
      },
      body: JSON.stringify(event),
      cache: "no-store",
    });

    if (!response.ok && process.env.NODE_ENV !== "production") {
      console.warn(`[mini-trello] Realtime emit failed with status ${response.status}.`);
    }
  } catch {
    // Realtime is optional for this learning project; failed emits should not break mutations.
  }
}