import { USER_ROLES, USER_STATUS } from "../../src/constants/user.js";
import { res, ref } from "./helpers.js";
import { INTENTS, POST_STATUS, CLOSE_REASONS, CUSTODY_STATE } from "../../src/constants/post.js";
import { REPORT_REASON, REPORT_STATUS, REPORT_ACTION } from "../../src/constants/report.js";
import { TICKET_STATUS, TICKET_TIER } from "../../src/constants/tickets.js";
import { MATCH_HISTORY_EVENTS } from "../../src/constants/match-history.js";

const errorResponse = (description) =>
  res(description, ref("Error"));

export default {
  securitySchemes: {
    bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
  },

  schemas: {
    Error: {
      type: "object",
      properties: {
        error: {
          type: "object",
          properties: {
            code: { type: "string", example: "TOKEN_INVALID" },
            message: { type: "string" },
            correlation_id: { type: "string", nullable: true },
            retryable: { type: "boolean" },
            details: { type: "object", additionalProperties: true },
          },
          required: ["code", "message", "retryable"],
        },
      },
    },

    Message: {
      type: "object",
      properties: { message: { type: "string" } },
    },

    User: {
      type: "object",
      properties: {
        _id: { type: "string", example: "665f1c2e8a1b2c3d4e5f6a7b" },
        firstName: { type: "string" },
        lastName: { type: "string" },
        email: { type: "string", format: "email" },
        phone: { type: "string", nullable: true },
        role: { type: "string", enum: Object.values(USER_ROLES) },
        status: { type: "string", enum: Object.values(USER_STATUS) },
        bannedAt: { type: "string", format: "date-time", nullable: true },
        bannedBy: { type: "string", nullable: true },
        banReason: { type: "string", nullable: true },
        passwordChangedAt: {
          type: "string",
          format: "date-time",
          nullable: true,
        },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
      },
    },

    Pagination: {
      type: "object",
      properties: {
        total: { type: "integer" },
        page: { type: "integer" },
        limit: { type: "integer" },
        totalPages: { type: "integer" },
      },
    },

    PageMeta: {
      type: "object",
      description: "Output of paginationMeta()",
      properties: {
        page: { type: "integer" },
        limit: { type: "integer" },
        total: { type: "integer" },
        totalPages: { type: "integer" },
        hasNextPage: { type: "boolean" },
        hasPrevPage: { type: "boolean" },
      },
    },

    TicketPostRef: {
      type: "object",
      description: "Populated post inside a ticket (or just the id on some endpoints)",
      properties: {
        _id: { type: "string" },
        intent: { type: "string", enum: Object.values(INTENTS) },
        title: { type: "string" },
        description: { type: "string" },
        status: { type: "string", enum: Object.values(POST_STATUS) },
        activeMatch: { type: "string", nullable: true },
        createdBy: { type: "string" },
      },
    },

    SearchPost: {
      type: "object",
      description: "Post as returned by search (lean document, populated refs)",
      additionalProperties: true,
      properties: {
        _id: { type: "string" },
        referenceCode: { type: "string" },
        intent: { type: "string", enum: Object.values(INTENTS) },
        title: { type: "string" },
        description: { type: "string" },
        category: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            description: { type: "string" },
          },
        },
        place: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            zone: { type: "string" },
            lat: { type: "number", nullable: true },
            lng: { type: "number", nullable: true },
          },
        },
        color: { type: "string" },
        brand: { type: "string" },
        photos: { type: "array", items: { type: "string" } },
        start: { type: "string", format: "date-time", nullable: true },
        status: { type: "string", enum: Object.values(POST_STATUS) },
        distance_km: { type: "number", nullable: true, description: "Only when lat and lng are sent" },
        createdAt: { type: "string", format: "date-time" },
      },
    },

    Post: {
      type: "object",
      properties: {
        _id: { type: "string" },
        referenceCode: { type: "string", example: "LF-1A2B3C4D" },
        intent: { type: "string", enum: Object.values(INTENTS) },
        title: { type: "string" },
        description: { type: "string" },
        category: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            icon: { type: "string" },
          },
        },
        place: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            zone: { type: "string" },
            lat: { type: "number" },
            lng: { type: "number" },
          },
        },
        placeDetails: { type: "string" },
        color: { type: "string" },
        brand: { type: "string" },
        photos: { type: "array", items: { type: "string", format: "uri" } },
        secret_detail: { type: "string", description: "Only returned to staff" },
        start: { type: "string", format: "date-time", nullable: true },
        end: { type: "string", format: "date-time", nullable: true },
        createdBy: { type: "string" },
        contact: {
          type: "object",
          properties: {
            name: { type: "string" },
            phone: { type: "string" },
          },
        },
        status: { type: "string", enum: Object.values(POST_STATUS) },
        closeReason: { type: "string", enum: Object.values(CLOSE_REASONS) },
        closedAt: { type: "string", format: "date-time" },
        expiresAt: { type: "string", format: "date-time" },
        activeMatch: { type: "string", nullable: true },
        isHidden: { type: "boolean" },
        isDeleted: { type: "boolean" },
        deletedAt: { type: "string", format: "date-time" },
        custody: {
          type: "object",
          properties: {
            state: { type: "string", enum: Object.values(CUSTODY_STATE) },
            depositDeadline: { type: "string", format: "date-time" },
            isOverdue: { type: "boolean" },
            depositedAt: { type: "string", format: "date-time" },
            receivedBy: { type: "string" },
            receivedAt: { type: "string", format: "date-time" },
            storageSpot: { type: "string" },
          },
        },
        restitution: {
          type: "object",
          properties: {
            returnedTo: { type: "string" },
            idChecked: { type: "boolean" },
            notes: { type: "string" },
            handledBy: { type: "string" },
            date: { type: "string", format: "date-time" },
          },
        },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
      },
    },

    PostPage: {
      type: "object",
      properties: {
        items: { type: "array", items: { $ref: "#/components/schemas/Post" } },
        meta: { $ref: "#/components/schemas/PageMeta" },
      },
    },

    Report: {
      type: "object",
      properties: {
        _id: { type: "string" },
        post: { type: "string" },
        reporter: { type: "string" },
        reason: { type: "string", enum: Object.values(REPORT_REASON) },
        description: { type: "string" },
        status: { type: "string", enum: Object.values(REPORT_STATUS) },
        handledBy: { type: "string", nullable: true },
        handledAt: { type: "string", format: "date-time", nullable: true },
        resolutionNote: { type: "string" },
        actionTaken: { type: "string", enum: Object.values(REPORT_ACTION) },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
      },
    },

    Ticket: {
      type: "object",
      description: "A proposed match between a lost post and a found post",
      properties: {
        _id: { type: "string" },
        lostId: { oneOf: [{ type: "string" }, ref("TicketPostRef")] },
        foundId: { oneOf: [{ type: "string" }, ref("TicketPostRef")] },
        scores: {
          type: "object",
          properties: {
            semantic: { type: "number" },
            visual: { type: "number" },
            spatial: { type: "number" },
            temporal: { type: "number" },
            total: { type: "number" },
          },
        },
        tier: { type: "string", enum: Object.values(TICKET_TIER) },
        reasons: { type: "array", items: { type: "string" } },
        status: { type: "string", enum: Object.values(TICKET_STATUS) },
        meeting: {
          type: "object",
          properties: {
            place: { type: "string" },
            scheduledAt: { type: "string", format: "date-time" },
            notes: { type: "string" },
            requestedBy: { type: "string" },
            confirmedBy: { type: "string" },
            confirmedAt: { type: "string", format: "date-time" },
          },
        },
        createdAt: { type: "string", format: "date-time" },
      },
    },

    MatchHistory: {
      type: "object",
      properties: {
        _id: { type: "string" },
        ticket: { type: "string" },
        lostPost: { type: "string" },
        foundPost: { type: "string" },
        actor: {
          type: "object",
          nullable: true,
          description: "Null for system events",
          properties: {
            _id: { type: "string" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            role: { type: "string" },
          },
        },
        actorRole: { type: "string", description: "User role, or SYSTEM", example: "SYSTEM" },
        eventType: { type: "string", enum: Object.values(MATCH_HISTORY_EVENTS) },
        fromStatus: { type: "string", nullable: true },
        toStatus: { type: "string", nullable: true },
        details: { type: "object", nullable: true, additionalProperties: true },
        createdAt: { type: "string", format: "date-time" },
      },
    },

    Notification: {
      type: "object",
      properties: {
        _id: { type: "string" },
        recipient: { type: "string" },
        type: {
          type: "string",
          enum: [
            "MATCH_FOUND", "MATCH_ACCEPTED", "MATCH_REFUSED",
            "MEETING_REQUESTED", "MEETING_CONFIRMED", "MEETING_REJECTED",
            "DEPOSIT_REQUESTED", "RECEIVED_BY_STAFF", "RESTITUTED",
          ],
        },
        title: { type: "string" },
        message: { type: "string" },
        data: { type: "object", additionalProperties: true },
        isRead: { type: "boolean" },
        readAt: { type: "string", format: "date-time", nullable: true },
        createdAt: { type: "string", format: "date-time" },
      },
    },
  },

  responses: {
    Validation: res(
      "Validation failed. details maps each field to [{ code, params }]",
      {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "VALIDATION_ERROR" },
              message: { type: "string" },
              retryable: { type: "boolean" },
              details: {
                type: "object",
                example: { title: [{ code: "TOO_SHORT", params: { limit: 3 } }] },
                additionalProperties: true,
              },
            },
          },
        },
      },
    ),
    BadRequest: errorResponse("Business rule violated (400)"),
    Unauthorized: errorResponse("Missing, invalid, expired or revoked token, or account pending/suspended"),
    Forbidden: errorResponse("Role not allowed, or action forbidden"),
    NotFound: errorResponse("Resource not found"),
    Conflict: errorResponse("Conflict with the current state"),
  },
};