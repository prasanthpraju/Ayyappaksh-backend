
export default {
  routes: [
    {
      method: "POST",
      path: "/community-posts/:documentId/like",
      handler: "community-post.like",
      config: {
        auth: false,
      },
    },
    {
      method: "POST",
      path: "/community-posts/:documentId/share",
      handler: "community-post.share",
      config: {
        auth: false,
      },
    },
  ],
};
