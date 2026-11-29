import { res, ref, secured, errors, pathId, pageParams } from "../helpers.js";

export default {
  "/api/v1/notifications": {
    get: {
      tags: ["Notifications"],
      summary: "List my notifications",
      security: secured,
      parameters: pageParams(100),
      responses: {
        200: res("Notifications", {
          type: "object",
          additionalProperties: true,
          properties: { success: { type: "boolean" } },
        }),
      },
    },
  },

  "/api/v1/notifications/unread-count": {
    get: {
      tags: ["Notifications"],
      summary: "Count unread notifications",
      security: secured,
      responses: {
        200: res("Count", {
          type: "object",
          properties: { success: { type: "boolean" }, unreadCount: { type: "integer" } },
        }),
      },
    },
  },

  "/api/v1/notifications/read-all": {
    patch: {
      tags: ["Notifications"],
      summary: "Mark all notifications as read",
      security: secured,
      responses: {
        200: res("Done", {
          type: "object",
          properties: {
            success: { type: "boolean" },
            message: { type: "string" },
            modifiedCount: { type: "integer" },
          },
        }),
      },
    },
  },

  "/api/v1/notifications/{id}/read": {
    patch: {
      tags: ["Notifications"],
      summary: "Mark one notification as read",
      security: secured,
      parameters: [pathId("id")],
      responses: {
        200: res("Done", {
          type: "object",
          properties: {
            success: { type: "boolean" },
            message: { type: "string" },
            notification: ref("Notification"),
          },
        }),
        ...errors("NotFound"),
      },
    },
  },
};