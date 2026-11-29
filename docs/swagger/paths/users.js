import { body, res, ref, secured, errors, idParam } from "../helpers.js";

const messageOnly = (description) => res(description, ref("Message"));

const userResult = (description) =>
  res(description, {
    type: "object",
    properties: { message: { type: "string" }, data: ref("User") },
  });

export default {
  "/api/v1/users/me/password": {
    patch: {
      tags: ["Users"],
      summary: "Change my password",
      security: secured,
      requestBody: body({
        type: "object",
        required: ["currentPassword", "newPassword"],
        properties: {
          currentPassword: { type: "string" },
          newPassword: {
            type: "string",
            minLength: 8,
            maxLength: 128,
            description: "Must differ from the current password",
          },
        },
      }),
      responses: {
        200: messageOnly("Password changed"),
        ...errors("Unauthorized", "Forbidden"),
      },
    },
  },

  "/api/v1/users/me": {
    delete: {
      tags: ["Users"],
      summary: "Delete my account",
      description:
        "Anonymizes the account. Lost posts and found posts still with the finder are deleted; found posts held by staff are kept.",
      security: secured,
      responses: {
        200: messageOnly("Account deleted"),
        ...errors("Unauthorized", "Forbidden", "NotFound"),
      },
    },
  },

  "/api/v1/users/personnel": {
    get: {
      tags: ["Users"],
      summary: "List active personnel (ADMIN)",
      security: secured,
      parameters: [
        {
          name: "page",
          in: "query",
          schema: { type: "integer", minimum: 1, default: 1 },
        },
        {
          name: "limit",
          in: "query",
          schema: { type: "integer", minimum: 1, maximum: 100, default: 10 },
        },
      ],
      responses: {
        200: res("Personnel list", {
          type: "object",
          properties: {
            data: { type: "array", items: ref("User") },
            pagination: ref("Pagination"),
          },
        }),
        ...errors("Unauthorized", "Forbidden"),
      },
    },
    post: {
      tags: ["Users"],
      summary: "Create a personnel account (ADMIN)",
      security: secured,
      requestBody: body({
        type: "object",
        required: ["firstName", "lastName", "email", "password"],
        properties: {
          firstName: { type: "string", minLength: 2, maxLength: 50 },
          lastName: { type: "string", minLength: 2, maxLength: 50 },
          email: { type: "string", format: "email" },
          password: { type: "string", minLength: 8, maxLength: 128 },
          phone: { type: "string", maxLength: 20 },
        },
      }),
      responses: {
        201: userResult("Personnel created"),
        ...errors("Unauthorized", "Forbidden", "Conflict"),
      },
    },
  },

  "/api/v1/users/personnel/{id}": {
    patch: {
      tags: ["Users"],
      summary: "Update a personnel account (ADMIN)",
      description: "At least one field is required. You cannot modify yourself.",
      security: secured,
      parameters: [idParam],
      requestBody: body({
        type: "object",
        minProperties: 1,
        properties: {
          firstName: { type: "string", minLength: 2, maxLength: 50 },
          lastName: { type: "string", minLength: 2, maxLength: 50 },
          email: { type: "string", format: "email" },
          phone: { type: "string", maxLength: 20 },
        },
      }),
      responses: {
        200: userResult("Personnel updated"),
        ...errors("BadRequest", "Unauthorized", "Forbidden", "NotFound", "Conflict"),
      },
    },
    delete: {
      tags: ["Users"],
      summary: "Delete a personnel account (ADMIN)",
      description: "Anonymizes the account. You cannot delete yourself.",
      security: secured,
      parameters: [idParam],
      responses: {
        200: messageOnly("Personnel deleted"),
        ...errors("BadRequest", "Unauthorized", "Forbidden", "NotFound"),
      },
    },
  },

  "/api/v1/users/{id}/ban": {
    patch: {
      tags: ["Users"],
      summary: "Suspend a user (ADMIN, PERSONNEL)",
      description:
        "Sets the status to SUSPENDED. Only ACTIVE accounts can be suspended. Admins and yourself cannot be suspended, and only admins can suspend personnel.",
      security: secured,
      parameters: [idParam],
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: { reason: { type: "string", maxLength: 500 } },
            },
          },
        },
      },
      responses: {
        200: userResult("User suspended"),
        ...errors("BadRequest", "Unauthorized", "Forbidden", "NotFound", "Conflict"),
      },
    },
  },

  "/api/v1/users/{id}/unban": {
    patch: {
      tags: ["Users"],
      summary: "Restore a suspended user (ADMIN, PERSONNEL)",
      security: secured,
      parameters: [idParam],
      responses: {
        200: userResult("User restored"),
        ...errors("BadRequest", "Unauthorized", "Forbidden", "NotFound", "Conflict"),
      },
    },
  },
};