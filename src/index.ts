import type { Core } from "@strapi/strapi";

const LIVE_UID = "api::live-broadcast.live-broadcast";

function getFrontendUrl(): string {
  return (
    process.env.FRONTEND_URL ||
    process.env.CUSTOMER_FRONTEND_URL ||
    "http://192.168.1.9:3000"
  ).replace(/\/+$/, "");
}

function buildLiveUrls(documentId: string) {
  const baseUrl = getFrontendUrl();
  const encodedId = encodeURIComponent(documentId);

  return {
    livePageUrl: `${baseUrl}/#community/live/${encodedId}`,
    adminBroadcastUrl: `${baseUrl}/#community/broadcast/${encodedId}`,
  };
}

async function saveUrlsDirectly(strapi: Core.Strapi, event: any) {
  const entry = event?.result;
  if (!entry?.documentId) return;

  const { livePageUrl, adminBroadcastUrl } = buildLiveUrls(entry.documentId);

  if (
    entry.livePageUrl === livePageUrl &&
    entry.adminBroadcastUrl === adminBroadcastUrl
  ) {
    return;
  }

  try {
    // Runs a fresh query on the table outside Strapi's closed Knex transaction
    const meta = strapi.db.metadata.get(LIVE_UID);
    const tableName = meta.tableName;

    await strapi.db
      .connection(tableName)
      .where({ document_id: entry.documentId })
      .update({
        live_page_url: livePageUrl,
        admin_broadcast_url: adminBroadcastUrl,
      });

    strapi.log.info(
      `[Live Broadcast] Saved URLs for ${entry.documentId}: ${livePageUrl} | ${adminBroadcastUrl}`
    );
  } catch (err) {
    strapi.log.error("[Live Broadcast] Failed to save URLs:", err);
  }
}

export default {
  register() {},

  bootstrap({ strapi }: { strapi: Core.Strapi }) {
    strapi.db.lifecycles.subscribe({
      models: [LIVE_UID],

      async afterCreate(event) {
        await saveUrlsDirectly(strapi, event);
      },

      async afterUpdate(event) {
        await saveUrlsDirectly(strapi, event);
      },
    });
  },
};