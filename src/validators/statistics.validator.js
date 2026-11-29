import Joi from "joi";
import { INTENTS } from "../constants/post.js";
import {
  STATS_INTERVALS,
  DEFAULT_INTERVAL,
  DEFAULT_TOP_LIMIT,
  MAX_TOP_LIMIT,
} from "../constants/statistics.js";

const period = {
  from: Joi.date().iso(),
  to: Joi.date().iso().min(Joi.ref("from")),
};

const interval = Joi.string()
  .valid(...Object.values(STATS_INTERVALS))
  .default(DEFAULT_INTERVAL);

const limit = Joi.number()
  .integer()
  .min(1)
  .max(MAX_TOP_LIMIT)
  .default(DEFAULT_TOP_LIMIT);

const intent = Joi.string().valid(...Object.values(INTENTS));

const overviewQuery = Joi.object({ ...period }).with("to", "from");

const postsQuery = Joi.object({ ...period, interval, intent }).with(
  "to",
  "from",
);

const usersQuery = Joi.object({ ...period, interval, limit }).with(
  "to",
  "from",
);

const reportsQuery = Joi.object({ ...period, interval, limit }).with(
  "to",
  "from",
);

const placesQuery = Joi.object({ ...period, intent, limit }).with("to", "from");

const categoriesQuery = Joi.object({ ...period, intent, limit }).with(
  "to",
  "from",
);

const matchesQuery = Joi.object({ ...period, interval }).with("to", "from");

export default {
  overviewQuery,
  postsQuery,
  usersQuery,
  reportsQuery,
  placesQuery,
  categoriesQuery,
  matchesQuery,
};
