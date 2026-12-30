import { factories } from "@strapi/strapi";

export default factories.createCoreController(
  "api::community-post.community-post",
  ({ strapi }) => ({
    // Like or unlike a post
    async like(ctx) {
      try {
        const { documentId } = ctx.params;
        const { liked } = ctx.request.body as { liked?: boolean };

        if (typeof liked !== "boolean") {
          return ctx.badRequest("liked must be true or false.");
        }

        const publishedPost = await strapi
          .documents("api::community-post.community-post")
          .findOne({
            documentId,
            status: "published",
          });

        if (!publishedPost) {
          return ctx.notFound("Published community post not found.");
        }

        const currentCount = Math.max(0, Number(publishedPost.likeCount ?? 0));
        const likeCount = liked
          ? currentCount + 1
          : Math.max(0, currentCount - 1);

        // Update both draft and published rows sharing this documentId
        const updated = await strapi.db
          .query("api::community-post.community-post")
          .updateMany({
            where: { documentId },
            data: { likeCount },
          });

        strapi.log.info(
          `[LIKE] documentId=${documentId} likeCount=${likeCount} updatedRows=${updated.count}`
        );

        ctx.body = {
          liked,
          likeCount,
        };
      } catch (error) {
        strapi.log.error("Community like error:", error);
        return ctx.internalServerError("Unable to update like.");
      }
    },

    // Increment share count
    async share(ctx) {
      try {
        const { documentId } = ctx.params;

        const publishedPost = await strapi
          .documents("api::community-post.community-post")
          .findOne({
            documentId,
            status: "published",
          });

        if (!publishedPost) {
          return ctx.notFound("Published community post not found.");
        }

        const shareCount =
          Math.max(0, Number(publishedPost.shareCount ?? 0)) + 1;

        // Update both draft and published rows sharing this documentId
        const updated = await strapi.db
          .query("api::community-post.community-post")
          .updateMany({
            where: { documentId },
            data: { shareCount },
          });

        strapi.log.info(
          `[SHARE] documentId=${documentId} shareCount=${shareCount} updatedRows=${updated.count}`
        );

        ctx.body = {
          shareCount,
        };
      } catch (error) {
        strapi.log.error("Community share error:", error);
        return ctx.internalServerError("Unable to update share count.");
      }
    },
  })
);