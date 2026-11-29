import Post from "../models/post.js";
import User from "../models/user.js";
import Report from "../models/report.js";
import Place from "../models/place.js";
import Category from "../models/category.js";
import Ticket from "../models/Ticket.js";
import {
  INTENTS,
  POST_STATUS,
  CLOSE_REASONS,
  CUSTODY_STATE,
} from "../constants/post.js";
import {
  REPORT_STATUS,
  REPORT_REASON,
  REPORT_ACTION,
  REPORT_PENDING_STATUSES,
} from "../constants/report.js";
import { USER_ROLES, USER_STATUS } from "../constants/user.js";
import { TICKET_STATUS, TICKET_TIER } from "../constants/tickets.js";
import {
  resolvePeriod,
  dateRange,
  percentage,
  msToHours,
  round,
  countMap,
  sumValues,
  countIf,
  firstCount,
  timelineStages,
} from "../utils/statistics.js";

const values = Object.values;

// Soft-deleted posts never count, except in the moderation block.
const LIVE = { isDeleted: { $ne: true } };

// A found item that has not reached the office yet and whose deadline passed.
const UNDEPOSITED_STATES = [
  CUSTODY_STATE.WITH_FINDER,
  CUSTODY_STATE.DEPOSIT_REQUIRED,
  CUSTODY_STATE.OFFICE_PENDING,
];
const OVERDUE_DEPOSIT = {
  "custody.isOverdue": true,
  "custody.state": { $in: UNDEPOSITED_STATES },
};

const isLost = { $eq: ["$intent", INTENTS.LOST] };
const isFound = { $eq: ["$intent", INTENTS.FOUND] };
const isResolved = { $eq: ["$closeReason", CLOSE_REASONS.RESOLVED] };

const groupCount = (field) => ({
  $group: { _id: `$${field}`, count: { $sum: 1 } },
});

const present = (period, interval) => ({
  from: period.from,
  to: period.to,
  ...(interval && { interval }),
});

// Adds the resolution rate to a { total, resolved } row.
const withRate = ({ resolved, total, ...rest }) => ({
  ...rest,
  total,
  resolved,
  resolutionRate: percentage(resolved, total),
});

const overview = async (query) => {
  const period = resolvePeriod(query);

  const [[posts], totalUsers, activeUsers, newUsers, pendingReports] =
    await Promise.all([
      Post.aggregate([
        {
          $facet: {
            inPeriod: [
              { $match: { createdAt: dateRange(period), ...LIVE } },
              {
                $group: {
                  _id: null,
                  total: { $sum: 1 },
                  lost: countIf(isLost),
                  found: countIf(isFound),
                  resolved: countIf(isResolved),
                },
              },
            ],
            byStatus: [{ $match: LIVE }, groupCount("status")],
            hidden: [
              { $match: { isHidden: true, ...LIVE } },
              { $count: "count" },
            ],
            overdueDeposits: [
              { $match: { ...LIVE, ...OVERDUE_DEPOSIT } },
              { $count: "count" },
            ],
          },
        },
      ]),
      User.countDocuments(),
      User.countDocuments({ status: USER_STATUS.ACTIVE }),
      User.countDocuments({ createdAt: dateRange(period) }),
      Report.countDocuments({ status: { $in: REPORT_PENDING_STATUSES } }),
    ]);

  const inPeriod = posts.inPeriod[0] ?? {
    total: 0,
    lost: 0,
    found: 0,
    resolved: 0,
  };
  const byStatus = countMap(posts.byStatus, values(POST_STATUS));

  return {
    period: present(period),
    // Activity during the period
    posts: {
      total: inPeriod.total,
      lost: inPeriod.lost,
      found: inPeriod.found,
      resolved: inPeriod.resolved,
      resolutionRate: percentage(inPeriod.resolved, inPeriod.total),
    },
    // Situation right now, whatever the period
    current: {
      activePosts: byStatus[POST_STATUS.ACTIVE],
      matchedPosts: byStatus[POST_STATUS.MATCHED],
      closedPosts: byStatus[POST_STATUS.CLOSED],
      hiddenPosts: firstCount(posts.hidden),
      overdueDeposits: firstCount(posts.overdueDeposits),
      pendingReports,
    },
    users: {
      total: totalUsers,
      active: activeUsers,
      newInPeriod: newUsers,
    },
  };
};

const posts = async ({ intent, interval, ...range }) => {
  const period = resolvePeriod(range);

  const [result] = await Post.aggregate([
    {
      $match: { createdAt: dateRange(period), ...(intent && { intent }) },
    },
    {
      $facet: {
        byIntent: [{ $match: LIVE }, groupCount("intent")],
        byStatus: [{ $match: LIVE }, groupCount("status")],
        byCloseReason: [
          { $match: { ...LIVE, closeReason: { $ne: null } } },
          groupCount("closeReason"),
        ],
        resolution: [
          {
            $match: {
              ...LIVE,
              closeReason: CLOSE_REASONS.RESOLVED,
              closedAt: { $ne: null },
            },
          },
          {
            $group: {
              _id: null,
              avgMs: { $avg: { $subtract: ["$closedAt", "$createdAt"] } },
            },
          },
        ],
        moderation: [
          {
            $group: {
              _id: null,
              hidden: countIf({
                $and: [
                  { $eq: ["$isHidden", true] },
                  { $ne: ["$isDeleted", true] },
                ],
              }),
              deleted: countIf({ $eq: ["$isDeleted", true] }),
            },
          },
        ],
        custodyByState: [
          { $match: { ...LIVE, intent: INTENTS.FOUND } },
          groupCount("custody.state"),
        ],
        custodyOverdue: [
          { $match: { ...LIVE, ...OVERDUE_DEPOSIT } },
          { $count: "count" },
        ],
        timeline: [
          { $match: LIVE },
          ...timelineStages("createdAt", interval, {
            lost: countIf(isLost),
            found: countIf(isFound),
          }),
        ],
      },
    },
  ]);

  const byStatus = countMap(result.byStatus, values(POST_STATUS));
  const byCloseReason = countMap(result.byCloseReason, values(CLOSE_REASONS));
  const total = sumValues(byStatus);
  const moderation = result.moderation[0] ?? { hidden: 0, deleted: 0 };

  return {
    period: present(period, interval),
    total,
    byIntent: countMap(result.byIntent, values(INTENTS)),
    byStatus,
    byCloseReason,
    resolutionRate: percentage(byCloseReason[CLOSE_REASONS.RESOLVED], total),
    avgResolutionHours: msToHours(result.resolution[0]?.avgMs),
    moderation: { hidden: moderation.hidden, deleted: moderation.deleted },
    custody: {
      byState: countMap(result.custodyByState, values(CUSTODY_STATE)),
      overdueDeposits: firstCount(result.custodyOverdue),
    },
    timeline: result.timeline,
  };
};

const users = async ({ interval, limit, ...range }) => {
  const period = resolvePeriod(range);
  const inPeriod = { createdAt: dateRange(period) };

  const [[accounts], [contributors]] = await Promise.all([
    // Accounts
    User.aggregate([
      {
        $facet: {
          total: [{ $count: "count" }],
          byRole: [groupCount("role")],
          byStatus: [groupCount("status")],
          newInPeriod: [{ $match: inPeriod }, { $count: "count" }],
          timeline: [
            { $match: inPeriod },
            ...timelineStages("createdAt", interval),
          ],
        },
      },
    ]),
    // Members who posted during the period
    Post.aggregate([
      { $match: { ...inPeriod, ...LIVE } },
      {
        $group: {
          _id: "$createdBy",
          posts: { $sum: 1 },
          lost: countIf(isLost),
          found: countIf(isFound),
          resolved: countIf(isResolved),
        },
      },
      {
        $facet: {
          activeUsers: [{ $count: "count" }],
          top: [
            { $sort: { posts: -1, _id: 1 } },
            { $limit: limit },
            {
              $lookup: {
                from: User.collection.name,
                localField: "_id",
                foreignField: "_id",
                pipeline: [{ $project: { firstName: 1, lastName: 1 } }],
                as: "user",
              },
            },
            { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
            {
              $project: {
                _id: 0,
                userId: "$_id",
                firstName: "$user.firstName",
                lastName: "$user.lastName",
                posts: 1,
                lost: 1,
                found: 1,
                resolved: 1,
              },
            },
          ],
        },
      },
    ]),
  ]);

  return {
    period: present(period, interval),
    total: firstCount(accounts.total),
    byRole: countMap(accounts.byRole, values(USER_ROLES)),
    byStatus: countMap(accounts.byStatus, values(USER_STATUS)),
    newInPeriod: firstCount(accounts.newInPeriod),
    activeUsers: firstCount(contributors.activeUsers),
    topContributors: contributors.top,
    registrations: accounts.timeline,
  };
};

const reports = async ({ interval, limit, ...range }) => {
  const period = resolvePeriod(range);

  const [[result], backlog] = await Promise.all([
    Report.aggregate([
      { $match: { createdAt: dateRange(period) } },
      {
        $facet: {
          byStatus: [groupCount("status")],
          byReason: [groupCount("reason")],
          byAction: [
            { $match: { handledAt: { $ne: null } } },
            groupCount("actionTaken"),
          ],
          handling: [
            { $match: { handledAt: { $ne: null } } },
            {
              $group: {
                _id: null,
                avgMs: { $avg: { $subtract: ["$handledAt", "$createdAt"] } },
              },
            },
          ],
          mostReportedPosts: [
            {
              $group: {
                _id: "$post",
                reports: { $sum: 1 },
                lastReportedAt: { $max: "$createdAt" },
              },
            },
            { $sort: { reports: -1, lastReportedAt: -1 } },
            { $limit: limit },
            {
              $lookup: {
                from: Post.collection.name,
                localField: "_id",
                foreignField: "_id",
                pipeline: [
                  { $project: { title: 1, intent: 1, status: 1, isHidden: 1 } },
                ],
                as: "post",
              },
            },
            { $unwind: { path: "$post", preserveNullAndEmptyArrays: true } },
            {
              $project: {
                _id: 0,
                postId: "$_id",
                reports: 1,
                lastReportedAt: 1,
                title: "$post.title",
                intent: "$post.intent",
                status: "$post.status",
                isHidden: "$post.isHidden",
              },
            },
          ],
          timeline: timelineStages("createdAt", interval),
        },
      },
    ]),
    // Moderation queue right now, whatever the period
    Report.countDocuments({ status: { $in: REPORT_PENDING_STATUSES } }),
  ]);

  const byStatus = countMap(result.byStatus, values(REPORT_STATUS));

  return {
    period: present(period, interval),
    total: sumValues(byStatus),
    byStatus,
    byReason: countMap(result.byReason, values(REPORT_REASON)),
    byAction: countMap(result.byAction, values(REPORT_ACTION)),
    avgHandlingHours: msToHours(result.handling[0]?.avgMs),
    backlog,
    mostReportedPosts: result.mostReportedPosts,
    timeline: result.timeline,
  };
};

const matches = async ({ interval, ...range }) => {
  const period = resolvePeriod(range);

  const [result] = await Ticket.aggregate([
    { $match: { createdAt: dateRange(period) } },
    {
      $facet: {
        byStatus: [groupCount("status")],
        byTier: [groupCount("tier")],
        score: [{ $group: { _id: null, avg: { $avg: "$scores.total" } } }],
        timeline: timelineStages("createdAt", interval),
      },
    },
  ]);

  const byStatus = countMap(result.byStatus, values(TICKET_STATUS));
  const total = sumValues(byStatus);
  const avgScore = result.score[0]?.avg;

  return {
    period: present(period, interval),
    total,
    byStatus,
    byTier: countMap(result.byTier, values(TICKET_TIER)),
    avgScore: avgScore == null ? null : round(avgScore, 2),
    // share of proposed matches that ended with the object handed back
    successRate: percentage(byStatus[TICKET_STATUS.RESTITUTED], total),
    timeline: result.timeline,
  };
};

/**
 * Posts of the period grouped by a referenced entity (place / category),
 * with the lost / found split and the resolution rate of each group.
 * `extraFacets` lets a caller add more breakdowns on the grouped rows.
 */
const breakdownPosts = async ({
  groupField,
  model,
  fields,
  intent,
  limit,
  range,
  extraFacets = {},
}) => {
  const period = resolvePeriod(range);

  const [result] = await Post.aggregate([
    {
      $match: {
        createdAt: dateRange(period),
        ...LIVE,
        ...(intent && { intent }),
      },
    },
    {
      $group: {
        _id: `$${groupField}`,
        total: { $sum: 1 },
        lost: countIf(isLost),
        found: countIf(isFound),
        resolved: countIf(isResolved),
      },
    },
    {
      $lookup: {
        from: model.collection.name,
        localField: "_id",
        foreignField: "_id",
        pipeline: [{ $project: Object.fromEntries(fields.map((f) => [f, 1])) }],
        as: "doc",
      },
    },
    { $unwind: { path: "$doc", preserveNullAndEmptyArrays: true } },
    {
      $facet: {
        distinct: [{ $count: "count" }],
        items: [
          { $sort: { total: -1, _id: 1 } },
          { $limit: limit },
          {
            $project: {
              _id: 0,
              id: "$_id",
              ...Object.fromEntries(fields.map((f) => [f, `$doc.${f}`])),
              total: 1,
              lost: 1,
              found: 1,
              resolved: 1,
            },
          },
        ],
        ...extraFacets,
      },
    },
  ]);

  return { period, result };
};

const places = async ({ intent, limit, ...range }) => {
  const { period, result } = await breakdownPosts({
    groupField: "place",
    model: Place,
    fields: ["name", "zone"],
    intent,
    limit,
    range,
    extraFacets: {
      byZone: [
        {
          $group: {
            _id: { $ifNull: ["$doc.zone", "unspecified"] },
            total: { $sum: "$total" },
            lost: { $sum: "$lost" },
            found: { $sum: "$found" },
            resolved: { $sum: "$resolved" },
          },
        },
        { $sort: { total: -1, _id: 1 } },
        {
          $project: {
            _id: 0,
            zone: "$_id",
            total: 1,
            lost: 1,
            found: 1,
            resolved: 1,
          },
        },
      ],
    },
  });

  return {
    period: present(period),
    totalPlaces: firstCount(result.distinct),
    topPlaces: result.items.map(withRate),
    byZone: result.byZone.map(withRate),
  };
};

const categories = async ({ intent, limit, ...range }) => {
  const { period, result } = await breakdownPosts({
    groupField: "category",
    model: Category,
    fields: ["name"],
    intent,
    limit,
    range,
  });

  return {
    period: present(period),
    totalCategories: firstCount(result.distinct),
    topCategories: result.items.map(withRate),
  };
};

export default {
  overview,
  posts,
  users,
  reports,
  matches,
  places,
  categories,
};
