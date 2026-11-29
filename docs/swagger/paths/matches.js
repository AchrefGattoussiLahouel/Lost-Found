import { body, res, ref, secured, errors, query, pathId, pageParams } from "../helpers.js";
import { TICKET_STATUS, TICKET_TIER } from "../../../src/constants/tickets.js";

const list = (description) =>
  res(description, {
    type: "object",
    properties: { data: { type: "array", items: ref("Ticket") } },
  });

const ticketPage = res("Page of tickets", {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        items: { type: "array", items: ref("Ticket") },
        meta: {
          type: "object",
          properties: {
            page: { type: "integer" },
            limit: { type: "integer" },
            total: { type: "integer" },
            pages: { type: "integer" },
          },
        },
      },
    },
  },
});

const journalResult = (description) =>
  res(description, {
    type: "object",
    properties: { data: { type: "array", items: ref("MatchHistory") } },
  });

const one = (description) =>
  res(description, {
    type: "object",
    properties: { message: { type: "string" }, data: ref("Ticket") },
  });

const op = (summary, extra = {}) => ({
  tags: ["Matches"],
  summary,
  security: secured,
  ...extra,
});

const JOURNAL_NOTE = "Returns a plain array. Defaults are page 1, limit 20.";

export default {
  "/api/v1/match/mine": {
    get: op("List my match tickets", { responses: { 200: list("Tickets") } }),
  },

  "/api/v1/match/history": {
    get: op("List all tickets (ADMIN, PERSONNEL)", {
      parameters: [
        ...pageParams(50),
        query("status", { type: "string", enum: Object.values(TICKET_STATUS) }),
        query("tier", { type: "string", enum: Object.values(TICKET_TIER) }),
      ],
      responses: { 200: ticketPage, ...errors("Forbidden") },
    }),
  },

  "/api/v1/match/journal": {
    get: op("Match event journal (ADMIN, PERSONNEL)", {
      description: JOURNAL_NOTE,
      parameters: pageParams(100),
      responses: { 200: journalResult("Journal entries, newest first"), ...errors("Forbidden") },
    }),
  },

  "/api/v1/match/journal/post/{postId}": {
    get: op("Journal for a post (ADMIN, PERSONNEL)", {
      description: JOURNAL_NOTE,
      parameters: [pathId("postId"), ...pageParams(100)],
      responses: { 200: journalResult("Journal entries, newest first"), ...errors("Forbidden") },
    }),
  },

  "/api/v1/match/journal/ticket/{ticketId}": {
    get: op("Journal for a ticket (ADMIN, PERSONNEL)", {
      description: JOURNAL_NOTE,
      parameters: [pathId("ticketId"), ...pageParams(100)],
      responses: { 200: journalResult("Journal entries, newest first"), ...errors("Forbidden") },
    }),
  },

  "/api/v1/match/post/{postId}": {
    get: op("List tickets for a post", {
      parameters: [pathId("postId")],
      responses: { 200: list("Tickets"), ...errors("NotFound") },
    }),
  },

  "/api/v1/match/{ticketId}": {
    get: op("Get a ticket", {
      parameters: [pathId("ticketId")],
      responses: {
        200: res("Ticket", { type: "object", properties: { data: ref("Ticket") } }),
        ...errors("Forbidden", "NotFound"),
      },
    }),
  },

  "/api/v1/match/{ticketId}/accept": {
    patch: op("Accept a match", {
      "x-keep-403": true,
      parameters: [pathId("ticketId")],
      responses: { 200: one("Match accepted"), ...errors("Forbidden", "NotFound", "Conflict") },
    }),
  },

  "/api/v1/match/{ticketId}/refuse": {
    patch: op("Refuse a match", {
      "x-keep-403": true,
      parameters: [pathId("ticketId")],
      responses: { 200: one("Match refused"), ...errors("Forbidden", "NotFound", "Conflict") },
    }),
  },

  // ----- Restitution -----

  "/api/v1/restitution/{ticketId}/meeting/request": {
    post: {
      tags: ["Restitution"],
      summary: "Request a meeting to hand over the item",
      security: secured,
      "x-keep-403": true,
      parameters: [pathId("ticketId")],
      requestBody: body({
        type: "object",
        required: ["place"],
        properties: {
          place: { type: "string", minLength: 2, maxLength: 200 },
          scheduledAt: { type: "string", format: "date-time" },
          notes: { type: "string", maxLength: 1000 },
        },
      }),
      responses: { 200: one("Meeting requested"), ...errors("Forbidden", "NotFound", "Conflict") },
    },
  },

  "/api/v1/restitution/{ticketId}/meeting/confirm": {
    patch: {
      tags: ["Restitution"],
      summary: "Confirm the requested meeting",
      security: secured,
      "x-keep-403": true,
      parameters: [pathId("ticketId")],
      responses: { 200: one("Meeting confirmed"), ...errors("Forbidden", "NotFound", "Conflict") },
    },
  },

  "/api/v1/restitution/{ticketId}/meeting/reject": {
    patch: {
      tags: ["Restitution"],
      summary: "Reject the requested meeting",
      security: secured,
      "x-keep-403": true,
      parameters: [pathId("ticketId")],
      requestBody: body({
        type: "object",
        properties: { notes: { type: "string", maxLength: 1000 } },
      }),
      responses: { 200: one("Meeting rejected"), ...errors("Forbidden", "NotFound", "Conflict") },
    },
  },

  "/api/v1/restitution/{ticketId}/deposit/request": {
    post: {
      tags: ["Restitution"],
      summary: "Ask the finder to deposit the item with staff",
      security: secured,
      "x-keep-403": true,
      parameters: [pathId("ticketId")],
      requestBody: body({
        type: "object",
        properties: {
          storageSpot: { type: "string", maxLength: 100 },
          notes: { type: "string", maxLength: 1000 },
        },
      }),
      responses: { 200: one("Deposit requested"), ...errors("Forbidden", "NotFound", "Conflict") },
    },
  },

  "/api/v1/restitution/{ticketId}/staff/receive": {
    patch: {
      tags: ["Restitution"],
      summary: "Staff confirms receipt of the item",
      security: secured,
      "x-keep-403": true,
      parameters: [pathId("ticketId")],
      requestBody: body({
        type: "object",
        required: ["storageSpot"],
        properties: { storageSpot: { type: "string", minLength: 1, maxLength: 100 } },
      }),
      responses: { 200: one("Item received"), ...errors("Forbidden", "NotFound", "Conflict") },
    },
  },

  "/api/v1/restitution/{ticketId}/confirm": {
    patch: {
      tags: ["Restitution"],
      summary: "Confirm the item was returned to its owner",
      security: secured,
      "x-keep-403": true,
      parameters: [pathId("ticketId")],
      requestBody: body({
        type: "object",
        properties: {
          returnedTo: { type: "string", minLength: 2, maxLength: 200 },
          idChecked: { type: "boolean" },
          notes: { type: "string", maxLength: 1000 },
        },
      }),
      responses: { 200: one("Restitution confirmed"), ...errors("Forbidden", "NotFound", "Conflict") },
    },
  },
};