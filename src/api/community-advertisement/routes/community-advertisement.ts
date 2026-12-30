import { factories } from "@strapi/strapi";

export default factories.createCoreRouter(
  "api::community-advertisement.community-advertisement" as Parameters<
    typeof factories.createCoreRouter
  >[0],
);
