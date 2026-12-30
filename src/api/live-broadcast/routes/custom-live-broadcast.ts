export default {
  routes: [
    {
      method: "GET",
      path: "/live-broadcasts/active",
      handler: "live-broadcast.active",
      config: { auth: false },
    },
    {
      method: "GET",
      path: "/live-broadcasts/:documentId/token",
      handler: "live-broadcast.token",
      config: { auth: false },
    },
    {
      method: "GET",
      path: "/live-broadcasts/:documentId/viewers",
      handler: "live-broadcast.viewerCount",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/live-broadcasts/:documentId/viewers/join",
      handler: "live-broadcast.join",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/live-broadcasts/:documentId/viewers/heartbeat",
      handler: "live-broadcast.heartbeat",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/live-broadcasts/:documentId/viewers/leave",
      handler: "live-broadcast.leave",
      config: { auth: false },
    },
  ],
};