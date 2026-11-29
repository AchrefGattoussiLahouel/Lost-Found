import Ticket from "../models/Ticket.js";
import Post from "../models/post.js";
import { isStaff } from "../rules/post.rules.js";
import { TICKET_STATUS } from "../constants/tickets.js";
import {
  POST_STATUS,
  CLOSE_REASONS,
  CUSTODY_STATE,
} from "../constants/post.js";
import { MATCH_HISTORY_EVENTS } from "../constants/match-history.js";
import { MatchHistoryService } from "./match-history.service.js";
import errors from "../errors/index.js";

const { NotFoundError, ConflictError, AuthorizationError } = errors;

export class RestitutionService {
  constructor() {
    this.history = new MatchHistoryService();
  }

  async load(ticketId) {
    const ticket = await Ticket.findById(ticketId)
      .populate("lostId", "_id intent title status createdBy restitution")
      .populate("foundId", "_id intent title status createdBy custody");

    if (!ticket) throw new NotFoundError("Ticket", ticketId);
    return ticket;
  }

  isOwner(post, actor) {
    return post.createdBy.toString() === actor._id.toString();
  }

  assertTransition(ticket, allowed) {
    if (!allowed.includes(ticket.status)) {
      throw new ConflictError(
        { status: ticket.status },
        `Cannot perform restitution while the ticket is ${ticket.status}.`,
      );
    }
  }

  record(ticket, actor, eventType, fromStatus, toStatus, details = null) {
    return this.history.record({
      ticket,
      lostPost: ticket.lostId,
      foundPost: ticket.foundId,
      actor,
      eventType,
      fromStatus,
      toStatus,
      details,
    });
  }

  async requestMeeting(ticketId, actor, data) {
    const ticket = await this.load(ticketId);
    if (!this.isOwner(ticket.lostId, actor)) throw new AuthorizationError();
    this.assertTransition(ticket, [
      TICKET_STATUS.ACCEPTED,
      TICKET_STATUS.MEETING_REJECTED,
    ]);

    const fromStatus = ticket.status;
    ticket.status = TICKET_STATUS.MEETING_REQUESTED;
    ticket.meeting = {
      place: data.place,
      scheduledAt: data.scheduledAt ?? null,
      notes: data.notes ?? null,
      requestedBy: actor._id,
    };
    await ticket.save();

    await this.record(
      ticket,
      actor,
      MATCH_HISTORY_EVENTS.MEETING_REQUESTED,
      fromStatus,
      ticket.status,
      ticket.meeting,
    );

    return ticket;
  }

  async confirmMeeting(ticketId, actor) {
    const ticket = await this.load(ticketId);
    if (!this.isOwner(ticket.foundId, actor)) throw new AuthorizationError();
    this.assertTransition(ticket, [TICKET_STATUS.MEETING_REQUESTED]);

    const fromStatus = ticket.status;
    ticket.status = TICKET_STATUS.MEETING_CONFIRMED;
    ticket.meeting.confirmedBy = actor._id;
    ticket.meeting.confirmedAt = new Date();
    await ticket.save();

    await this.record(
      ticket,
      actor,
      MATCH_HISTORY_EVENTS.MEETING_CONFIRMED,
      fromStatus,
      ticket.status,
      ticket.meeting,
    );

    return ticket;
  }

  async rejectMeeting(ticketId, actor, data = {}) {
    const ticket = await this.load(ticketId);
    if (!this.isOwner(ticket.foundId, actor)) throw new AuthorizationError();
    this.assertTransition(ticket, [TICKET_STATUS.MEETING_REQUESTED]);

    const fromStatus = ticket.status;
    ticket.status = TICKET_STATUS.MEETING_REJECTED;
    ticket.meeting.notes = data.notes ?? ticket.meeting.notes;
    await ticket.save();

    await this.record(
      ticket,
      actor,
      MATCH_HISTORY_EVENTS.MEETING_REJECTED,
      fromStatus,
      ticket.status,
      ticket.meeting,
    );

    return ticket;
  }

  async requestDeposit(ticketId, actor, data = {}) {
    const ticket = await this.load(ticketId);
    if (!this.isOwner(ticket.foundId, actor)) throw new AuthorizationError();
    this.assertTransition(ticket, [
      TICKET_STATUS.ACCEPTED,
      TICKET_STATUS.MEETING_REQUESTED,
      TICKET_STATUS.MEETING_REJECTED,
    ]);

    const fromStatus = ticket.status;
    ticket.status = TICKET_STATUS.DEPOSIT_REQUESTED;
    await ticket.save();

    await Post.updateOne(
      { _id: ticket.foundId._id },
      {
        $set: {
          "custody.state": CUSTODY_STATE.OFFICE_PENDING,
          "custody.depositRequiredAt": new Date(),
          "custody.storageSpot": data.storageSpot ?? null,
        },
      },
    );

    await this.record(
      ticket,
      actor,
      MATCH_HISTORY_EVENTS.DEPOSIT_REQUESTED,
      fromStatus,
      ticket.status,
      { notes: data.notes ?? null, storageSpot: data.storageSpot ?? null },
    );

    return ticket;
  }

  async receiveByStaff(ticketId, actor, data) {
    const ticket = await this.load(ticketId);
    if (!isStaff(actor)) throw new AuthorizationError();
    this.assertTransition(ticket, [TICKET_STATUS.DEPOSIT_REQUESTED]);

    const fromStatus = ticket.status;
    ticket.status = TICKET_STATUS.AT_STAFF;
    await ticket.save();

    await Post.updateOne(
      { _id: ticket.foundId._id },
      {
        $set: {
          "custody.state": CUSTODY_STATE.AT_OFFICE,
          "custody.receivedBy": actor._id,
          "custody.receivedAt": new Date(),
          "custody.storageSpot": data.storageSpot,
        },
      },
    );

    await this.record(
      ticket,
      actor,
      MATCH_HISTORY_EVENTS.RECEIVED_BY_STAFF,
      fromStatus,
      ticket.status,
      { storageSpot: data.storageSpot },
    );

    return ticket;
  }

  async confirmRestitution(ticketId, actor, data = {}) {
    const ticket = await this.load(ticketId);
    const lostOwner = this.isOwner(ticket.lostId, actor);
    const staff = isStaff(actor);

    if (!lostOwner && !staff) throw new AuthorizationError();
    this.assertTransition(ticket, [
      TICKET_STATUS.MEETING_CONFIRMED,
      TICKET_STATUS.AT_STAFF,
    ]);

    const fromStatus = ticket.status;
    ticket.status = TICKET_STATUS.RESTITUTED;
    await ticket.save();

    const now = new Date();
    await Post.updateMany(
      { _id: { $in: [ticket.lostId._id, ticket.foundId._id] } },
      {
        $set: {
          status: POST_STATUS.CLOSED,
          closeReason: CLOSE_REASONS.RESOLVED,
          closedAt: now,
          activeMatch: null,
        },
      },
    );

    await Post.updateOne(
      { _id: ticket.lostId._id },
      {
        $set: {
          restitution: {
            returnedTo: data.returnedTo ?? null,
            idChecked: data.idChecked ?? false,
            notes: data.notes ?? null,
            handledBy: actor._id,
            date: now,
          },
        },
      },
    );

    await Post.updateOne(
      { _id: ticket.foundId._id },
      { $set: { "custody.state": CUSTODY_STATE.RETURNED } },
    );

    await this.record(
      ticket,
      actor,
      MATCH_HISTORY_EVENTS.RESTITUTED,
      fromStatus,
      ticket.status,
      {
        returnedTo: data.returnedTo ?? null,
        idChecked: data.idChecked ?? false,
        notes: data.notes ?? null,
      },
    );

    return ticket;
  }
}
