import { body, res, ref, secured, errors, pathId } from "../helpers.js";
import { POST_STATUS } from "../../../src/constants/post.js";

const postOp = (summary, description) => ({
  tags: ["Moderation"],
  summary: `${summary} (ADMIN)`,
  ...(description && { description }),
  security: secured,
  parameters: [pathId("id")],
  responses: {
    200: res("Done", {
      type: "object",
      properties: {
        message: { type: "string" },
        data: { type: "object", properties: { post: ref("Post") } },
      },
    }),
    ...errors("Forbidden", "NotFound"),
  },
});

const userOp = (summary) => ({
  tags: ["Moderation"],
  summary: `${summary} (ADMIN)`,
  security: secured,
  parameters: [pathId("id")],
  responses: {
    200: res("Done", {
      type: "object",
      properties: {
        message: { type: "string" },
        data: { type: "object", properties: { user: ref("User") } },
      },
    }),
    ...errors("Forbidden", "NotFound"),
  },
});

export default {
  "/api/v1/moderation/post/{id}/hide": { patch: postOp("Hide a post") },
  "/api/v1/moderation/post/{id}/restore": { patch: postOp("Unhide a post") },
  "/api/v1/moderation/post/{id}/delete": { patch: postOp("Delete a post") },
  "/api/v1/moderation/post/{id}/restore-delete": {
    patch: postOp("Restore a deleted post"),
  },
  "/api/v1/moderation/post/{id}/status": {
    patch: {
      ...postOp("Force a post status"),
      requestBody: body({
        type: "object",
        required: ["status"],
        properties: { status: { type: "string", enum: Object.values(POST_STATUS) } },
      }),
    },
  },
  "/api/v1/moderation/user/{id}/suspend": { patch: userOp("Suspend a user") },
  "/api/v1/moderation/user/{id}/reactivate": { patch: userOp("Reactivate a user") },
};