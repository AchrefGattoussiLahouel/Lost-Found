import {
  DEFAULT_PERIOD_DAYS,
  STATS_TIMEZONE,
} from "../constants/statistics.js";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Turn the optional `from` / `to` query params into a concrete period.
 * Missing `to` = now, missing `from` = DEFAULT_PERIOD_DAYS before `to`.
 */
export const resolvePeriod = ({ from, to } = {}) => {
  const end = to ? new Date(to) : new Date();
  const start = from
    ? new Date(from)
    : new Date(end.getTime() - DEFAULT_PERIOD_DAYS * DAY_MS);

  return { from: start, to: end };
};

/** Mongo range condition for a period, e.g. `{ createdAt: dateRange(p) }`. */
export const dateRange = ({ from, to }) => ({ $gte: from, $lte: to });

export const round = (value, digits = 1) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

export const percentage = (part, total) =>
  total ? round((part / total) * 100) : 0;

export const msToHours = (ms) =>
  ms === null || ms === undefined ? null : round(ms / HOUR_MS);

/**
 * `[{ _id: "lost", count: 4 }]` -> `{ lost: 4, found: 0 }`.
 * Every expected key is present, so clients never have to guess a missing one.
 */
export const countMap = (rows = [], keys = []) => {
  const map = Object.fromEntries(keys.map((key) => [key, 0]));

  for (const { _id, count } of rows) {
    if (_id !== null && _id !== undefined) map[_id] = count;
  }

  return map;
};

export const sumValues = (map) =>
  Object.values(map).reduce((sum, value) => sum + value, 0);

/** `$group` accumulator that counts the documents matching `condition`. */
export const countIf = (condition) => ({
  $sum: { $cond: [condition, 1, 0] },
});

/**
 * Pipeline stages that bucket documents by day / week / month.
 * Output: `[{ date: "2026-11-23", count, ...extra }]`, oldest first,
 * `date` being the first day of the bucket in STATS_TIMEZONE.
 * Buckets without any document are not returned.
 *
 * @param {string} field     Date field to bucket on (e.g. "createdAt")
 * @param {string} interval  "day" | "week" | "month"
 * @param {object} extra     Additional `$group` accumulators per bucket
 */
export const timelineStages = (field, interval, extra = {}) => {
  const bucket = {
    date: `$${field}`,
    unit: interval,
    timezone: STATS_TIMEZONE,
    ...(interval === "week" && { startOfWeek: "monday" }),
  };

  return [
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m-%d",
            timezone: STATS_TIMEZONE,
            date: { $dateTrunc: bucket },
          },
        },
        count: { $sum: 1 },
        ...extra,
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        date: "$_id",
        count: 1,
        ...Object.fromEntries(Object.keys(extra).map((key) => [key, 1])),
      },
    },
  ];
};

/** extracts the count from the first MongoDB result and safely returns 0 if no count exists. */
export const firstCount = (rows) => rows?.[0]?.count ?? 0;
