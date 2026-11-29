import { res, secured, query } from "../helpers.js";
import { INTENTS, POST_STATUS, CLOSE_REASONS, CUSTODY_STATE } from "../../../src/constants/post.js";
import { REPORT_STATUS, REPORT_REASON, REPORT_ACTION } from "../../../src/constants/report.js";
import { USER_ROLES, USER_STATUS } from "../../../src/constants/user.js";
import { TICKET_STATUS, TICKET_TIER } from "../../../src/constants/tickets.js";
import {
  STATS_INTERVALS,
  DEFAULT_INTERVAL,
  DEFAULT_TOP_LIMIT,
  MAX_TOP_LIMIT,
  DEFAULT_PERIOD_DAYS,
  STATS_TIMEZONE,
} from "../../../src/constants/statistics.js";

// ----- Query parameters -----

const from = query(
  "from",
  { type: "string", format: "date-time" },
  `Start of the period. Defaults to ${DEFAULT_PERIOD_DAYS} days before \`to\`.`,
);
const to = query(
  "to",
  { type: "string", format: "date-time" },
  "End of the period. Defaults to now. Requires `from` and must not be before it (otherwise 422).",
);
const interval = query(
  "interval",
  { type: "string", enum: Object.values(STATS_INTERVALS), default: DEFAULT_INTERVAL },
  `Bucket size of the timeline. Buckets are computed in the ${STATS_TIMEZONE} timezone, and weeks start on Monday.`,
);
const limit = query(
  "limit",
  { type: "integer", minimum: 1, maximum: MAX_TOP_LIMIT, default: DEFAULT_TOP_LIMIT },
  "Maximum number of rows in the top lists.",
);
const intent = query("intent", { type: "string", enum: Object.values(INTENTS) });

// ----- Response building blocks -----

const int = { type: "integer" };
const rate = { type: "number", description: "Percentage" };
const hours = { type: "number", nullable: true, description: "Null when there is no data" };

// An object with one integer counter per enum value (missing values are 0)
const counts = (enumObj, description) => ({
  type: "object",
  ...(description && { description }),
  properties: Object.fromEntries(Object.values(enumObj).map((v) => [v, int])),
});

const periodSchema = (withInterval = false) => ({
  type: "object",
  description: "The period actually used, after defaults were applied",
  properties: {
    from: { type: "string", format: "date-time" },
    to: { type: "string", format: "date-time" },
    ...(withInterval && { interval: { type: "string", enum: Object.values(STATS_INTERVALS) } }),
  },
});

const timeline = (description, extra = []) => ({
  type: "array",
  description: `${description}. Oldest first. Buckets with no data are omitted, so fill the gaps on the client.`,
  items: {
    type: "object",
    properties: {
      date: {
        type: "string",
        example: "2026-11-23",
        description: `First day of the bucket (YYYY-MM-DD, ${STATS_TIMEZONE}): the day itself, the Monday of the week, or the 1st of the month`,
      },
      count: int,
      ...Object.fromEntries(extra.map((key) => [key, int])),
    },
  },
});

const result = (description, properties) =>
  res(description, {
    type: "object",
    properties: {
      data: { type: "object", properties },
    },
  });

const op = (summary, description, parameters, response) => ({
  get: {
    tags: ["Statistics"],
    summary,
    description,
    security: secured,
    parameters,
    responses: { 200: response },
  },
});

const ADMIN_ONLY = "Admin only.";
const STAFF = "Admin and personnel.";

export default {
  "/api/v1/statistics/overview": op(
    "Global dashboard (ADMIN)",
    `${ADMIN_ONLY} \`posts\` and \`users.newInPeriod\` cover the period. \`current\` and the other \`users\` counters describe the situation right now. Soft-deleted posts are never counted.`,
    [from, to],
    result("Dashboard", {
      period: periodSchema(),
      posts: {
        type: "object",
        properties: { total: int, lost: int, found: int, resolved: int, resolutionRate: rate },
      },
      current: {
        type: "object",
        properties: {
          activePosts: int,
          matchedPosts: int,
          closedPosts: int,
          hiddenPosts: int,
          overdueDeposits: { ...int, description: "Found items not yet at the office whose deposit deadline passed" },
          pendingReports: int,
        },
      },
      users: { type: "object", properties: { total: int, active: int, newInPeriod: int } },
    }),
  ),

  "/api/v1/statistics/users": op(
    "User statistics (ADMIN)",
    ADMIN_ONLY,
    [from, to, interval, limit],
    result("User statistics", {
      period: periodSchema(true),
      total: int,
      byRole: counts(USER_ROLES),
      byStatus: counts(USER_STATUS),
      newInPeriod: int,
      activeUsers: {
        ...int,
        description: "Distinct accounts (members or staff) that created at least one post during the period",
      },
      topContributors: {
        type: "array",
        items: {
          type: "object",
          properties: {
            userId: { type: "string" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            posts: int,
            lost: int,
            found: int,
            resolved: int,
          },
        },
      },
      registrations: timeline("New accounts per interval"),
    }),
  ),

  "/api/v1/statistics/reports": op(
    "Report statistics (ADMIN)",
    `${ADMIN_ONLY} \`backlog\` is the moderation queue right now, whatever the period.`,
    [from, to, interval, limit],
    result("Report statistics", {
      period: periodSchema(true),
      total: int,
      byStatus: counts(REPORT_STATUS),
      byReason: counts(REPORT_REASON),
      byAction: counts(REPORT_ACTION, "Only reports that have been handled"),
      avgHandlingHours: hours,
      backlog: { ...int, description: "Reports still pending (open or in review)" },
      mostReportedPosts: {
        type: "array",
        items: {
          type: "object",
          properties: {
            postId: { type: "string" },
            reports: int,
            lastReportedAt: { type: "string", format: "date-time" },
            title: { type: "string" },
            intent: { type: "string", enum: Object.values(INTENTS) },
            status: { type: "string", enum: Object.values(POST_STATUS) },
            isHidden: { type: "boolean" },
          },
        },
      },
      timeline: timeline("Reports per interval"),
    }),
  ),

  "/api/v1/statistics/posts": op(
    "Post statistics (ADMIN, PERSONNEL)",
    `${STAFF} Counts posts created during the period. Soft-deleted posts are excluded everywhere except \`moderation.deleted\`.`,
    [from, to, interval, intent],
    result("Post statistics", {
      period: periodSchema(true),
      total: int,
      byIntent: counts(INTENTS),
      byStatus: counts(POST_STATUS),
      byCloseReason: counts(CLOSE_REASONS),
      resolutionRate: rate,
      avgResolutionHours: { ...hours, description: "Average time from creation to a `resolved` close" },
      moderation: { type: "object", properties: { hidden: int, deleted: int } },
      custody: {
        type: "object",
        properties: {
          byState: counts(CUSTODY_STATE, "Found posts only"),
          overdueDeposits: int,
        },
      },
      timeline: timeline("Posts per interval", ["lost", "found"]),
    }),
  ),

  "/api/v1/statistics/places": op(
    "Statistics by place (ADMIN, PERSONNEL)",
    `${STAFF} Posts of the period grouped by place and by zone.`,
    [from, to, intent, limit],
    result("Place statistics", {
      period: periodSchema(),
      totalPlaces: { ...int, description: "Number of distinct places with at least one post" },
      topPlaces: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            zone: { type: "string" },
            total: int,
            lost: int,
            found: int,
            resolved: int,
            resolutionRate: rate,
          },
        },
      },
      byZone: {
        type: "array",
        items: {
          type: "object",
          properties: {
            zone: { type: "string", description: "`unspecified` when the place has no zone" },
            total: int,
            lost: int,
            found: int,
            resolved: int,
            resolutionRate: rate,
          },
        },
      },
    }),
  ),

  "/api/v1/statistics/categories": op(
    "Statistics by category (ADMIN, PERSONNEL)",
    `${STAFF} Posts of the period grouped by category.`,
    [from, to, intent, limit],
    result("Category statistics", {
      period: periodSchema(),
      totalCategories: { ...int, description: "Number of distinct categories with at least one post" },
      topCategories: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            total: int,
            lost: int,
            found: int,
            resolved: int,
            resolutionRate: rate,
          },
        },
      },
    }),
  ),

  "/api/v1/statistics/matches": op(
    "Match statistics (ADMIN, PERSONNEL)",
    `${STAFF} \`successRate\` is the share of tickets that ended with the object handed back (\`restituted\`).`,
    [from, to, interval],
    result("Match statistics", {
      period: periodSchema(true),
      total: int,
      byStatus: counts(TICKET_STATUS),
      byTier: counts(TICKET_TIER),
      avgScore: { type: "number", nullable: true, description: "Average total score, null when there is no data" },
      successRate: rate,
      timeline: timeline("Tickets per interval"),
    }),
  ),
};