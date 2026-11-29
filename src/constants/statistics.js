export const STATS_INTERVALS = Object.freeze({
  DAY: "day",
  WEEK: "week",
  MONTH: "month",
});

export const DEFAULT_INTERVAL = STATS_INTERVALS.DAY;

// Period used when the client does not send `from` / `to`.
export const DEFAULT_PERIOD_DAYS = 30;

export const STATS_TIMEZONE = "Africa/Tunis";

export const DEFAULT_TOP_LIMIT = 10;
export const MAX_TOP_LIMIT = 50;
