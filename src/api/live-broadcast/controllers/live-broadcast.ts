import { factories } from "@strapi/strapi";
import { AccessToken } from "livekit-server-sdk";

const UID = "api::live-broadcast.live-broadcast";

// In-memory active viewer sessions (for a single Strapi process).
const activeViewers = new Map<string, Map<string, number>>();
const HEARTBEAT_TIMEOUT = 30_000;

function getSessions(documentId: string) {
  if (!activeViewers.has(documentId)) {
    activeViewers.set(documentId, new Map());
  }
  return activeViewers.get(documentId)!;
}

function cleanSessions(documentId: string) {
  const sessions = getSessions(documentId);
  const now = Date.now();

  for (const [sessionId, lastSeen] of sessions.entries()) {
    if (now - lastSeen > HEARTBEAT_TIMEOUT) {
      sessions.delete(sessionId);
    }
  }

  return sessions;
}

function getEventStatus(event: {
  isVisible?: boolean;
  publishedAt?: string | null;
  startTime?: string;
  endTime?: string;
}): "LIVE" | "SCHEDULED" | "ENDED" | "HIDDEN" {
  const now = Date.now();
  const start = new Date(event.startTime || "").getTime();
  const end = new Date(event.endTime || "").getTime();

  if (!event.isVisible || !event.publishedAt) return "HIDDEN";
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return "HIDDEN";
  }
  if (now >= end) return "ENDED";
  if (now >= start) return "LIVE";
  return "SCHEDULED";
}

function getFrontendUrl(): string {
  return (
    process.env.FRONTEND_URL ||
    process.env.CUSTOMER_FRONTEND_URL ||
    "http://192.168.1.9:3000"
  ).replace(/\/+$/, "");
}

export default factories.createCoreController(UID, ({ strapi }) => ({
  async active(ctx) {
    const events = await strapi.documents(UID).findMany({
      filters: { isVisible: true },
      status: "published",
      sort: ["startTime:asc"],
      populate: ["thumbnail"],
    });

    const now = Date.now();
    const baseUrl = getFrontendUrl();

    const visibleEvents = events
      .filter((event: any) => {
        const start = new Date(event.startTime).getTime();
        const end = new Date(event.endTime).getTime();

        return (
          event.isVisible === true &&
          Number.isFinite(start) &&
          Number.isFinite(end) &&
          end > start &&
          now < end
        );
      })
      .map((event: any) => ({
        ...event,
        status: getEventStatus(event),
        livePageUrl:
          event.livePageUrl ||
          `${baseUrl}/#community/live/${encodeURIComponent(event.documentId)}`,
        adminBroadcastUrl:
          event.adminBroadcastUrl ||
          `${baseUrl}/#community/broadcast/${encodeURIComponent(event.documentId)}`,
      }));

    ctx.body = { data: visibleEvents };
  },

  async token(ctx) {
    const documentId = ctx.params.documentId;
    const role = ctx.query.role === "host" ? "host" : "viewer";

    const livekitUrl = process.env.LIVEKIT_URL;
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    if (!livekitUrl || !apiKey || !apiSecret) {
      return ctx.internalServerError(
        "LiveKit env vars missing: LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.",
      );
    }

    const event = await strapi.documents(UID).findFirst({
      filters: { documentId },
      status: "published",
    });

    if (!event) {
      return ctx.notFound("Live broadcast not found or not published.");
    }

    const roomName = `ayyappa-live-${documentId}`;
    const identity = `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const at = new AccessToken(apiKey, apiSecret, {
      identity,
      name: role === "host" ? "Temple Admin" : "Devotee",
      ttl: "4h",
    });

    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: role === "host",
      canSubscribe: true,
      canPublishData: role === "host",
    });

    const jwt = await at.toJwt();

    ctx.body = {
      token: jwt,
      url: livekitUrl,
      roomName,
      role,
    };
  },

  async viewerCount(ctx) {
    const documentId = ctx.params.documentId;
    ctx.body = {
      documentId,
      viewerCount: cleanSessions(documentId).size,
    };
  },

  async join(ctx) {
    const documentId = ctx.params.documentId;
    const sessionId = ctx.request.body?.sessionId;

    if (typeof sessionId !== "string" || sessionId.length < 10) {
      return ctx.badRequest("A valid sessionId is required.");
    }

    const event = await strapi.documents(UID).findFirst({
      filters: { documentId },
      status: "published",
    });

    if (!event) {
      return ctx.notFound("Broadcast not found.");
    }

    const sessions = cleanSessions(documentId);
    sessions.set(sessionId, Date.now());

    ctx.body = {
      success: true,
      viewerCount: sessions.size,
    };
  },

  async heartbeat(ctx) {
    const documentId = ctx.params.documentId;
    const sessionId = ctx.request.body?.sessionId;

    if (typeof sessionId !== "string") {
      return ctx.badRequest("A valid sessionId is required.");
    }

    const sessions = cleanSessions(documentId);
    if (sessions.has(sessionId)) {
      sessions.set(sessionId, Date.now());
    }

    ctx.body = { viewerCount: sessions.size };
  },

  async leave(ctx) {
    const documentId = ctx.params.documentId;
    const sessionId = ctx.request.body?.sessionId;

    if (typeof sessionId === "string") {
      const sessions = cleanSessions(documentId);
      sessions.delete(sessionId);
    }

    ctx.body = {
      success: true,
      viewerCount: cleanSessions(documentId).size,
    };
  },
}));