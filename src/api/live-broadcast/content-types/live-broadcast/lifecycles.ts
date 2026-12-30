const UID = "api::live-broadcast.live-broadcast";

function getFrontendUrl(): string {
  return (
    process.env.FRONTEND_URL ||
    process.env.CUSTOMER_FRONTEND_URL ||
    "http://192.168.1.9:3000"
  ).replace(/\/+$/, "");
}

function buildUrls(documentId: string) {
  const baseUrl = getFrontendUrl();
  const encodedId = encodeURIComponent(documentId);

  return {
    livePageUrl: `${baseUrl}/#community/live/${encodedId}`,
    adminBroadcastUrl: `${baseUrl}/#community/broadcast/${encodedId}`,
  };
}

function saveUrlsLater(event: any) {
  const entry = event?.result;
  if (!entry?.documentId) return;

  const { livePageUrl, adminBroadcastUrl } = buildUrls(entry.documentId);

  if (
    entry.livePageUrl === livePageUrl &&
    entry.adminBroadcastUrl === adminBroadcastUrl
  ) {
    return;
  }

  setImmediate(async () => {
    try {
      await strapi.db.query(UID).updateMany({
        where: { documentId: entry.documentId },
        data: {
          livePageUrl,
          adminBroadcastUrl,
        },
      });
      strapi.log.info(
        `[Live Broadcast] URLs saved for ${entry.documentId}\n` +
          `  livePageUrl:       ${livePageUrl}\n` +
          `  adminBroadcastUrl: ${adminBroadcastUrl}`
      );
    } catch (error) {
      strapi.log.error("[Live Broadcast] Failed to save URLs:", error);
    }
  });
}

export default {
  afterCreate(event: any) {
    saveUrlsLater(event);
  },

  afterUpdate(event: any) {
    saveUrlsLater(event);
  },
};