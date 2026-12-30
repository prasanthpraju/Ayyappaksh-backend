import { factories } from "@strapi/strapi";

export default factories.createCoreController(
  "api::community-advertisement.community-advertisement" as Parameters<
    typeof factories.createCoreController
  >[0],
);
