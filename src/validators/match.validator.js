import Joi from "joi";
import { TICKET_STATUS, TICKET_TIER } from "../constants/tickets.js";

const mongoObjectId = Joi.string().hex().length(24);

const ticketId = Joi.object({
  ticketId: mongoObjectId.required(),
});

const postId = Joi.object({
  postId: mongoObjectId.required(),
});

const historyQuery = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(50),
  status: Joi.string().valid(...Object.values(TICKET_STATUS)),
  tier: Joi.string().valid(...Object.values(TICKET_TIER)),
});

const journalQuery = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
});

const meetingRequest = Joi.object({
  place: Joi.string().trim().min(2).max(200).required(),
  scheduledAt: Joi.date().iso(),
  notes: Joi.string().trim().allow("").max(1000),
});

const meetingDecision = Joi.object({
  notes: Joi.string().trim().allow("").max(1000),
});

const depositRequest = Joi.object({
  storageSpot: Joi.string().trim().max(100),
  notes: Joi.string().trim().allow("").max(1000),
});

const staffReceive = Joi.object({
  storageSpot: Joi.string().trim().min(1).max(100).required(),
});

const restitutionConfirm = Joi.object({
  returnedTo: Joi.string().trim().min(2).max(200),
  idChecked: Joi.boolean(),
  notes: Joi.string().trim().allow("").max(1000),
});

export default {
  ticketId,
  postId,
  historyQuery,
  journalQuery,
  meetingRequest,
  meetingDecision,
  depositRequest,
  staffReceive,
  restitutionConfirm,
};
