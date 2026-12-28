import type { Core } from "@strapi/strapi";

const config = ({
  env,
}: Core.Config.Shared.ConfigParams): Core.Config.Server => ({
  host: env("HOST", "0.0.0.0"),
  port: env.int("PORT", 3330),

  url: env("PUBLIC_URL", "https://api.sriayyappakshetram.com"),

  // Strapi 5 proxy configuration
  proxy: {
    koa: true,
    maxIpsCount: 2,
  },

  app: {
    keys: env.array("APP_KEYS")!,
  },

  webhooks: {
    populateRelations: env.bool("WEBHOOKS_POPULATE_RELATIONS", false),
  },
});

export default config;
