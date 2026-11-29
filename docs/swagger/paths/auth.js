import { body, res, ref, secured, errors } from "../helpers.js";

const email = { type: "string", format: "email" };
const password = { type: "string", minLength: 8, maxLength: 128 };
const token = {
  type: "string",
  minLength: 64,
  maxLength: 64,
  pattern: "^[0-9a-fA-F]{64}$",
  description: "Raw token from the email link",
};

const messageOnly = (description) => res(description, ref("Message"));

export default {
  "/api/v1/auth/register": {
    post: {
      tags: ["Auth"],
      summary: "Register a new member account",
      description:
        "Creates a PENDING account and emails a verification link (valid 24h). No token is returned.",
      requestBody: body({
        type: "object",
        additionalProperties: false,
        required: ["firstName", "lastName", "email", "password"],
        properties: {
          firstName: { type: "string", minLength: 2, maxLength: 50 },
          lastName: { type: "string", minLength: 2, maxLength: 50 },
          email,
          password,
          phone: { type: "string", maxLength: 20 },
        },
      }),
      responses: {
        201: res("Account created", {
          type: "object",
          properties: {
            message: { type: "string" },
            data: {
              type: "object",
              properties: { user: ref("User"), message: { type: "string" } },
            },
          },
        }),
        ...errors("Conflict"),
      },
    },
  },

  "/api/v1/auth/login": {
    post: {
      tags: ["Auth"],
      summary: "Log in",
      description:
        "Only ACTIVE accounts can log in. Suspended and pending accounts are rejected.",
      requestBody: body({
        type: "object",
        additionalProperties: false,
        required: ["email", "password"],
        properties: { email, password: { type: "string" } },
      }),
      responses: {
        200: res("Logged in", {
          type: "object",
          properties: {
            message: { type: "string" },
            data: {
              type: "object",
              properties: { user: ref("User"), token: { type: "string" } },
            },
          },
        }),
        ...errors("Unauthorized"),
      },
    },
  },

  "/api/v1/auth/me": {
    get: {
      tags: ["Auth"],
      summary: "Get the authenticated user",
      security: secured,
      responses: {
        200: res("Current user", {
          type: "object",
          properties: {
            data: {
              type: "object",
              properties: { user: ref("User") },
            },
          },
        }),
        ...errors("Unauthorized", "Forbidden"),
      },
    },
  },

  "/api/v1/auth/logout": {
    post: {
      tags: ["Auth"],
      summary: "Log out",
      description: "Revokes the current token until its natural expiry.",
      security: secured,
      responses: {
        200: messageOnly("Logged out"),
        ...errors("Unauthorized", "Forbidden"),
      },
    },
  },

  "/api/v1/auth/verify-email": {
    post: {
      tags: ["Auth"],
      summary: "Verify an email address",
      description: "Activates a PENDING account using the token from the email.",
      requestBody: body({
        type: "object",
        additionalProperties: false,
        required: ["token"],
        properties: { token },
      }),
      responses: {
        200: messageOnly("Email verified"),
        ...errors("BadRequest"),
      },
    },
  },

  "/api/v1/auth/resend-verification": {
    post: {
      tags: ["Auth"],
      summary: "Resend the verification email",
      description:
        "Always returns 200, whether or not the account exists, to avoid leaking registered emails.",
      requestBody: body({
        type: "object",
        additionalProperties: false,
        required: ["email"],
        properties: { email },
      }),
      responses: {
        200: messageOnly("Request accepted"),
      },
    },
  },

  "/api/v1/auth/forgot-password": {
    post: {
      tags: ["Auth"],
      summary: "Request a password reset email",
      description:
        "Always returns 200. The reset link is valid for 1 hour and only sent to ACTIVE accounts.",
      requestBody: body({
        type: "object",
        additionalProperties: false,
        required: ["email"],
        properties: { email },
      }),
      responses: {
        200: messageOnly("Request accepted"),
      },
    },
  },

  "/api/v1/auth/reset-password": {
    post: {
      tags: ["Auth"],
      summary: "Reset the password with a token",
      description:
        "The token is single use. Tokens issued before the reset stop working.",
      requestBody: body({
        type: "object",
        additionalProperties: false,
        required: ["token", "newPassword"],
        properties: { token, newPassword: password },
      }),
      responses: {
        200: messageOnly("Password reset"),
        ...errors("BadRequest"),
      },
    },
  },
};