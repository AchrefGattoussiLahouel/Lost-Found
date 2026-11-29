import express from "express";
import matchController from "../controllers/match.controller.js";
import validate from "../middlewares/validate.js";
import AuthMiddleware from "../middlewares/auth.middleware.js";
import MatchSchema from "../validators/match.validator.js";
import { USER_ROLES } from "../constants/user.js";

const router = express.Router();

router.use(AuthMiddleware.authenticate);

router.get("/mine", matchController.mine);

router.get(
  "/history",
  AuthMiddleware.authorize(USER_ROLES.PERSONNEL, USER_ROLES.ADMIN),
  validate(MatchSchema.historyQuery, "query"),
  matchController.history,
);

router.get(
  "/journal",
  AuthMiddleware.authorize(USER_ROLES.PERSONNEL, USER_ROLES.ADMIN),
  validate(MatchSchema.journalQuery, "query"),
  matchController.journal,
);

router.get(
  "/journal/post/:postId",
  AuthMiddleware.authorize(USER_ROLES.PERSONNEL, USER_ROLES.ADMIN),
  validate(MatchSchema.postId, "params"),
  validate(MatchSchema.journalQuery, "query"),
  matchController.journalForPost,
);

router.get(
  "/journal/ticket/:ticketId",
  AuthMiddleware.authorize(USER_ROLES.PERSONNEL, USER_ROLES.ADMIN),
  validate(MatchSchema.ticketId, "params"),
  validate(MatchSchema.journalQuery, "query"),
  matchController.journalForTicket,
);

router.get(
  "/post/:postId",
  validate(MatchSchema.postId, "params"),
  matchController.forPost,
);

router.get(
  "/:ticketId",
  validate(MatchSchema.ticketId, "params"),
  matchController.getById,
);

router.patch(
  "/:ticketId/accept",
  validate(MatchSchema.ticketId, "params"),
  matchController.accept,
);

router.patch(
  "/:ticketId/refuse",
  validate(MatchSchema.ticketId, "params"),
  matchController.refuse,
);

export default router;
