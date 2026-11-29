import {
  body,
  res,
  ref,
  secured,
  errors,
  query,
  pathId,
  pageParams,
} from "../helpers.js";
import { INTENTS, POST_STATUS } from "../../../src/constants/post.js";

const objectId = { type: "string", pattern: "^[0-9a-fA-F]{24}$" };

const fields = {
  title: { type: "string", minLength: 3, maxLength: 120 },
  description: { type: "string", maxLength: 1000 },
  category: objectId,
  place: objectId,
  placeDetails: { type: "string", maxLength: 200 },
  start: {
    type: "string",
    format: "date-time",
    description: "Cannot be in the future",
  },
  end: {
    type: "string",
    format: "date-time",
    description: "Must be after start",
  },
  color: { type: "string", maxLength: 20 },
  brand: { type: "string", maxLength: 50 },
  photos: {
    type: "array",
    maxItems: 5,
    items: { type: "string", format: "uri" },
  },
  secret_detail: {
    type: "string",
    maxLength: 300,
    description: "Visible to staff only",
  },
};

const listQuery = [
  ...pageParams(50),
  query("intent", { type: "string", enum: Object.values(INTENTS) }),
  query("status", { type: "string", enum: Object.values(POST_STATUS) }),
];

const postResult = (description) =>
  res(description, {
    type: "object",
    properties: { message: { type: "string" }, data: ref("Post") },
  });

export default {
  "/api/v1/post": {
    post: {
      tags: ["Posts"],
      summary: "Create a lost or found post",
      description:
        "Members create posts for themselves. Staff may create posts on behalf of someone, " +
        "in which case `contact` is required when no owner is given. " +
        "A found post by a member starts with custody WITH_FINDER and a deposit deadline; " +
        "by staff it starts AT_OFFICE. Post expires after 30 days. " +
        "Unknown category or place returns 422 (INVALID_CATEGORY, INVALID_PLACE, CONTACT_REQUIRED).",
      security: secured,
      requestBody: body({
        type: "object",
        required: ["intent", "title", "category", "place", "start"],
        properties: {
          intent: { type: "string", enum: Object.values(INTENTS) },
          ...fields,
          createdBy: {
            ...objectId,
            description: "Optional owner (staff only)",
          },
          contact: {
            type: "object",
            required: ["name", "phone"],
            properties: {
              name: { type: "string", minLength: 2, maxLength: 100 },
              phone: { type: "string", maxLength: 20 },
            },
          },
        },
      }),
      responses: { 201: postResult("Post created") },
    },
  },

  "/api/v1/post/mine": {
    get: {
      tags: ["Posts"],
      summary: "List my posts",
      security: secured,
      parameters: listQuery,
      responses: {
        200: res("Page of posts", {
          type: "object",
          properties: { data: ref("PostPage") },
        }),
      },
    },
  },

  "/api/v1/post/all": {
    get: {
      tags: ["Posts"],
      summary: "List all posts (ADMIN, PERSONNEL)",
      security: secured,
      parameters: listQuery,
      responses: {
        200: res("Page of posts", {
          type: "object",
          properties: { data: ref("PostPage") },
        }),
        ...errors("Forbidden"),
      },
    },
  },

  "/api/v1/post/trash": {
    get: {
      tags: ["Posts"],
      summary: "List my deleted posts",
      security: secured,
      parameters: listQuery,
      responses: {
        200: res("Page of deleted posts", {
          type: "object",
          properties: {
            data: {
              type: "object",
              properties: {
                data: { type: "array", items: ref("Post") },
                meta: ref("PageMeta"),
              },
            },
          },
        }),
      },
    },
  },

  "/api/v1/post/{id}": {
    get: {
      tags: ["Posts"],
      summary: "Get a post",
      description:
        "Only the owner, the creator or staff can view it. Others get 404.",
      security: secured,
      parameters: [pathId("id")],
      responses: {
        200: res("Post", { type: "object", properties: { data: ref("Post") } }),
        ...errors("NotFound"),
      },
    },
    patch: {
      tags: ["Posts"],
      summary: "Update a post",
      description:
        "Only while the post is `active`. At least one field is required.",
      security: secured,
      parameters: [pathId("id")],
      requestBody: body({
        type: "object",
        minProperties: 1,
        properties: fields,
      }),
      responses: {
        200: postResult("Post updated"),
        ...errors("Forbidden", "NotFound"),
      },
    },
    delete: {
      tags: ["Posts"],
      summary: "Delete a post (soft delete)",
      security: secured,
      parameters: [pathId("id")],
      responses: {
        200: res("Deleted", ref("Message")),
        ...errors("NotFound", "Conflict"),
      },
    },
  },
  "/api/v1/post/{id}/deposit": {
    post: {
      tags: ["Posts"],
      summary: "Declare that I deposited a found item at the office",
      description:
        "Only the owner of a FOUND post. Custody must be WITH_FINDER or DEPOSIT_REQUIRED; " +
        "it becomes OFFICE_PENDING until the staff confirms reception. " +
        "Returns 409 if the post is already deposited, closed, not a found item, " +
        "or linked to a match (use the restitution endpoint instead: `managed_by_ticket`).",
      security: secured,
      parameters: [pathId("id")],
      responses: {
        200: postResult("Deposit recorded"),
        ...errors("Forbidden", "NotFound", "Conflict"),
      },
    },
  },
  "/api/v1/post/{id}/receive": {
    post: {
      tags: ["Posts"],
      summary:
        "Confirm reception of a found item at the office (ADMIN, PERSONNEL)",
      description:
        "Staff only. Custody must be WITH_FINDER, DEPOSIT_REQUIRED or OFFICE_PENDING; " +
        "it becomes AT_OFFICE and the storage spot is recorded. " +
        "Returns 409 if the post is closed, not a found item, or linked to a match.",
      security: secured,
      parameters: [pathId("id")],
      requestBody: body({
        type: "object",
        required: ["storageSpot"],
        properties: {
          storageSpot: {
            type: "string",
            minLength: 1,
            maxLength: 100,
            description: "Where the item is stored, e.g. Shelf 3",
          },
        },
      }),
      responses: {
        200: postResult("Object received at the office"),
        ...errors("Forbidden", "NotFound", "Conflict"),
      },
    },
  },
};
