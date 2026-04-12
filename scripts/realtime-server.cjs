/* eslint-disable @typescript-eslint/no-require-imports */

const fs = require("node:fs");
const http = require("node:http");
const processModule = require("node:process");
const { Server } = require("socket.io");

for (const envFileName of [".env", ".env.local"]) {
  if (fs.existsSync(envFileName)) {
    processModule.loadEnvFile(envFileName);
  }
}

function normalizeEnvValue(value) {
  return typeof value === "string" ? value.trim().replace(/^['\"]|['\"]$/g, "") : "";
}

const realtimePort = Number(process.env.PORT || process.env.REALTIME_PORT || 3002);
const internalSecret = normalizeEnvValue(process.env.REALTIME_INTERNAL_SECRET)
  || normalizeEnvValue(process.env.AUTH_SECRET)
  || "mini-trello-dev-secret";
const projectPresence = new Map();

function getRoomName(projectSlug) {
  return `project:${projectSlug}`;
}

function writeJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "Content-Type": "application/json" });
  response.end(JSON.stringify(payload));
}

function getProjectSockets(projectSlug) {
  if (!projectPresence.has(projectSlug)) {
    projectPresence.set(projectSlug, new Map());
  }

  return projectPresence.get(projectSlug);
}

function buildPresencePayload(projectSlug) {
  const sockets = getProjectSockets(projectSlug);
  const membersByUserId = new Map();

  for (const presence of sockets.values()) {
    const currentMember = membersByUserId.get(presence.userId);

    if (currentMember) {
      currentMember.connectionCount += 1;
      continue;
    }

    membersByUserId.set(presence.userId, {
      userId: presence.userId,
      name: presence.name,
      email: presence.email,
      image: presence.image,
      connectionCount: 1,
    });
  }

  return {
    projectSlug,
    members: Array.from(membersByUserId.values()).sort((left, right) => left.email.localeCompare(right.email)),
  };
}

function broadcastPresence(projectSlug) {
  io.to(getRoomName(projectSlug)).emit("project:presence", buildPresencePayload(projectSlug));
}

const server = http.createServer((request, response) => {
  if (request.method === "GET" && request.url === "/health") {
    writeJson(response, 200, { ok: true, port: realtimePort });
    return;
  }

  if (request.method !== "POST" || request.url !== "/emit") {
    writeJson(response, 404, { ok: false });
    return;
  }

  const authorizationHeader = request.headers.authorization;

  if (authorizationHeader !== `Bearer ${internalSecret}`) {
    writeJson(response, 401, { ok: false, error: "Unauthorized" });
    return;
  }

  let requestBody = "";

  request.on("data", (chunk) => {
    requestBody += chunk;
  });

  request.on("end", () => {
    try {
      const payload = JSON.parse(requestBody || "{}");

      if (typeof payload.projectSlug !== "string" || !payload.projectSlug.trim()) {
        writeJson(response, 400, { ok: false, error: "Missing projectSlug" });
        return;
      }

      const event = {
        projectSlug: payload.projectSlug,
        type: payload.type || "board.updated",
        triggeredAt: payload.triggeredAt || new Date().toISOString(),
      };

      io.to(getRoomName(event.projectSlug)).emit("project:updated", event);
      writeJson(response, 200, { ok: true });
    } catch {
      writeJson(response, 400, { ok: false, error: "Invalid JSON body" });
    }
  });
});

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

let keepAliveTimer = null;

io.on("connection", (socket) => {
  socket.on("project:join", (payload) => {
    if (!payload || typeof payload.projectSlug !== "string" || !payload.projectSlug.trim()) {
      return;
    }

    if (typeof payload.userId !== "string" || !payload.userId.trim() || typeof payload.email !== "string" || !payload.email.trim()) {
      return;
    }

    const previousProjectSlug = socket.data.projectSlug;

    if (previousProjectSlug && previousProjectSlug !== payload.projectSlug) {
      const previousProjectSockets = getProjectSockets(previousProjectSlug);
      previousProjectSockets.delete(socket.id);
      socket.leave(getRoomName(previousProjectSlug));
      broadcastPresence(previousProjectSlug);
    }

    const projectSockets = getProjectSockets(payload.projectSlug);
    projectSockets.set(socket.id, {
      userId: payload.userId,
      name: typeof payload.name === "string" ? payload.name : null,
      email: payload.email,
      image: typeof payload.image === "string" ? payload.image : null,
    });

    socket.data.projectSlug = payload.projectSlug;
    socket.join(getRoomName(payload.projectSlug));
    broadcastPresence(payload.projectSlug);
  });

  socket.on("disconnect", () => {
    const projectSlug = socket.data.projectSlug;

    if (!projectSlug) {
      return;
    }

    const projectSockets = getProjectSockets(projectSlug);
    projectSockets.delete(socket.id);

    if (projectSockets.size === 0) {
      projectPresence.delete(projectSlug);
    }

    broadcastPresence(projectSlug);
  });
});

server.on("error", (error) => {
  if (error && error.code === "EADDRINUSE") {
    console.log(`[mini-trello] Realtime server already running on http://localhost:${realtimePort}`);

    if (!keepAliveTimer) {
      keepAliveTimer = setInterval(() => {}, 1 << 30);
    }

    return;
  }

  throw error;
});

server.listen(realtimePort, () => {
  console.log(`[mini-trello] Realtime server listening on http://localhost:${realtimePort}`);
});