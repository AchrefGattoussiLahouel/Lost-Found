import { body, res, ref, secured, errors, query, pathId, pageParams } from "../helpers.js";
import { REPORT_REASON, REPORT_STATUS } from "../../../src/constants/report.js";

const reportResult = (description) =>
  res(description, {
    type: "object",
    properties: {
      message: { type: "string" },
      data: { type: "object", properties: { report: ref("Report") } },
    },
  });

const pagedReports = (description) =>
  res(description, {
    type: "object",
    properties: {
      data: { type: "array", items: ref("Report") },
      meta: ref("PageMeta"),
    },
  });

export default {
  "/api/v1/report": {
    post: {
      tags: ["Reports"],
      summary: "Report a post",
      description:
        "You cannot report your own post (403 CANNOT_REPORT_OWN_POST) or report the same post twice (409 REPORT_ALREADY_EXISTS).",
      "x-keep-403": true,
      security: secured,
      requestBody: body({
        type: "object",
        additionalProperties: false,
        required: ["post", "reason"],
        properties: {
          post: { type: "string", pattern: "^[0-9a-fA-F]{24}$" },
          reason: { type: "string", enum: Object.values(REPORT_REASON) },
          description: { type: "string", maxLength: 500, default: "" },
        },
      }),
      responses: { 201: reportResult("Report submitted"), ...errors("NotFound", "Conflict") },
    },
    get: {
      tags: ["Reports"],
      summary: "List all reports (ADMIN)",
      security: secured,
      parameters: [
        ...pageParams(50),
        query("status", { type: "string", enum: Object.values(REPORT_STATUS) }),
        query("reason", { type: "string", enum: Object.values(REPORT_REASON) }),
        query("post", { type: "string", pattern: "^[0-9a-fA-F]{24}$" }),
        query("sort", { type: "string", enum: ["newest", "oldest"], default: "newest" }),
      ],
      responses: { 200: pagedReports("Page of reports"), ...errors("Forbidden") },
    },
  },

  "/api/v1/report/mine": {
    get: {
      tags: ["Reports"],
      summary: "List my reports",
      security: secured,
      parameters: pageParams(50),
      responses: { 200: pagedReports("Page of my reports") },
    },
  },

  "/api/v1/report/{id}": {
    get: {
      tags: ["Reports"],
      summary: "Get a report (ADMIN)",
      security: secured,
      parameters: [pathId("id")],
      responses: { 200: res("Report", {
        type: "object",
        properties: { data: { type: "object", properties: { report: ref("Report") } } },
      }), ...errors("Forbidden", "NotFound") },
    },
    patch: {
      tags: ["Reports"],
      summary: "Process a report (ADMIN)",
      description:
        "`resolutionNote` is required when status is `resolved` or `dismissed`. " +
        "An already closed report returns 409 REPORT_ALREADY_CLOSED. An invalid transition returns 400 REPORT_STATUS_INVALID.",
      security: secured,
      parameters: [pathId("id")],
      requestBody: body({
        type: "object",
        additionalProperties: false,
        required: ["status"],
        properties: {
          status: {
            type: "string",
            enum: [REPORT_STATUS.IN_REVIEW, REPORT_STATUS.RESOLVED, REPORT_STATUS.DISMISSED],
          },
          resolutionNote: { type: "string", maxLength: 1000 },
        },
      }),
      responses: {
        200: reportResult("Report processed"),
        ...errors("BadRequest", "Forbidden", "NotFound", "Conflict"),
      },
    },
  },
};