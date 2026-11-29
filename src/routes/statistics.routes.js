import express from "express";
import statisticsController from "../controllers/statistics.controller.js";
import validate from "../middlewares/validate.js";
import Authmiddleware from "../middlewares/auth.middleware.js";
import Schema from "../validators/statistics.validator.js";
import { USER_ROLES } from "../constants/user.js";

const router = express.Router();

router.use(Authmiddleware.authenticate);

// Global dashboard
router.get(
  "/overview",
  Authmiddleware.authorize(USER_ROLES.ADMIN),
  validate(Schema.overviewQuery, "query"),
  statisticsController.overview,
);

router.get(
  "/users",
  Authmiddleware.authorize(USER_ROLES.ADMIN),
  validate(Schema.usersQuery, "query"),
  statisticsController.users,
);

router.get(
  "/reports",
  Authmiddleware.authorize(USER_ROLES.ADMIN),
  validate(Schema.reportsQuery, "query"),
  statisticsController.reports,
);

// Operational data about posts, places and categories
router.get(
  "/posts",
  Authmiddleware.authorize(USER_ROLES.ADMIN, USER_ROLES.PERSONNEL),
  validate(Schema.postsQuery, "query"),
  statisticsController.posts,
);

router.get(
  "/places",
  Authmiddleware.authorize(USER_ROLES.ADMIN, USER_ROLES.PERSONNEL),
  validate(Schema.placesQuery, "query"),
  statisticsController.places,
);

router.get(
  "/categories",
  Authmiddleware.authorize(USER_ROLES.ADMIN, USER_ROLES.PERSONNEL),
  validate(Schema.categoriesQuery, "query"),
  statisticsController.categories,
);

router.get(
  "/matches",
  Authmiddleware.authorize(USER_ROLES.ADMIN, USER_ROLES.PERSONNEL),
  validate(Schema.matchesQuery, "query"),
  statisticsController.matches,
);

export default router;
