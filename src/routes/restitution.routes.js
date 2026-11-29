import express from "express";
import restitutionController from "../controllers/restitution.controller.js";
import validate from "../middlewares/validate.js";
import AuthMiddleware from "../middlewares/auth.middleware.js";
import MatchSchema from "../validators/match.validator.js";

const router = express.Router();

router.use(AuthMiddleware.authenticate);

router.post(
  "/:ticketId/meeting/request",
  validate(MatchSchema.ticketId, "params"),
  validate(MatchSchema.meetingRequest),
  restitutionController.requestMeeting,
);

router.patch(
  "/:ticketId/meeting/confirm",
  validate(MatchSchema.ticketId, "params"),
  restitutionController.confirmMeeting,
);

router.patch(
  "/:ticketId/meeting/reject",
  validate(MatchSchema.ticketId, "params"),
  validate(MatchSchema.meetingDecision),
  restitutionController.rejectMeeting,
);

router.post(
  "/:ticketId/deposit/request",
  validate(MatchSchema.ticketId, "params"),
  validate(MatchSchema.depositRequest),
  restitutionController.requestDeposit,
);

router.patch(
  "/:ticketId/staff/receive",
  validate(MatchSchema.ticketId, "params"),
  validate(MatchSchema.staffReceive),
  restitutionController.receiveByStaff,
);

router.patch(
  "/:ticketId/confirm",
  validate(MatchSchema.ticketId, "params"),
  validate(MatchSchema.restitutionConfirm),
  restitutionController.confirmRestitution,
);

export default router;
