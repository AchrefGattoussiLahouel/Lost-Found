import Ticket from "../models/Ticket.js";
import Post from "../models/post.js";
import { isStaff } from "../rules/post.rules.js";
import { TICKET_STATUS, TICKET_TIER } from "../constants/tickets.js";
import errors from "../errors/index.js";
import { POST_STATUS } from "../constants/post.js";
import { MatchHistoryService } from "./match-history.service.js";
import { MATCH_HISTORY_EVENTS } from "../constants/match-history.js";
import notificationService from "./notification.service.js";

const { NotFoundError, ConflictError, AuthorizationError } = errors;

export class TicketService {
  constructor() {
    this.history = new MatchHistoryService();
  }

  recordHistory(ticket, lostPost, foundPost, eventType, actor, extra = {}) {
    return this.history.record({
      ticket,
      lostPost,
      foundPost,
      actor,
      eventType,
      ...extra,
    });
  }

  async insert({ lost, found, scores, tier, reasons = [] }) {
    const key = { lostId: lost._id, foundId: found._id };
    let ticket = await Ticket.findOne(key);

    if (!ticket) {
      ticket = await Ticket.create({
        ...key,
        scores,
        tier,
        reasons,
        status: TICKET_STATUS.PROPOSED,
      });

      await Promise.all([
        this.recordHistory(
          ticket,
          lost,
          found,
          MATCH_HISTORY_EVENTS.MATCH_CREATED,
          null,
          { toStatus: ticket.status, details: { scores, tier, reasons } },
        ),
        this.recordHistory(
          ticket,
          lost,
          found,
          MATCH_HISTORY_EVENTS.PROPOSAL_SENT,
          null,
          { toStatus: ticket.status, details: { tier } },
        ),
      ]);

      return { ticket, notify: tier === TICKET_TIER.ALERT };
    }

    if (ticket.status === TICKET_STATUS.PROPOSED) {
      ticket.scores = scores;
      ticket.tier = tier;
      ticket.reasons = reasons;
      await ticket.save();
    }

    return { ticket, notify: false };
  }

  listForPost(postId) {
    return Ticket.find({
      $or: [{ lostId: postId }, { foundId: postId }],
    })
      .populate("lostId", "intent title status createdBy")
      .populate("foundId", "intent title status createdBy")
      .sort({ createdAt: -1 })
      .lean();
  }

  async listAll(actor, { page = 1, limit = 10, status, tier } = {}) {
    if (!isStaff(actor)) throw new AuthorizationError();

    const filter = {};
    if (status) filter.status = status;
    if (tier) filter.tier = tier;

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Ticket.find(filter)
        .populate("lostId", "intent title status createdBy")
        .populate("foundId", "intent title status createdBy")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Ticket.countDocuments(filter),
    ]);

    return {
      items,
      meta: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  async listForUser(actor) {
    const posts = await Post.find({ createdBy: actor._id }).select("_id");

    if (!posts.length) return [];

    const postIds = posts.map((post) => post._id);

    return Ticket.find({
      $or: [{ lostId: { $in: postIds } }, { foundId: { $in: postIds } }],
      status: {
        $in: [
          TICKET_STATUS.PROPOSED,
          TICKET_STATUS.ACCEPTED,
          TICKET_STATUS.MEETING_REQUESTED,
          TICKET_STATUS.MEETING_CONFIRMED,
          TICKET_STATUS.MEETING_REJECTED,
          TICKET_STATUS.DEPOSIT_REQUESTED,
          TICKET_STATUS.AT_STAFF,
          TICKET_STATUS.RESTITUTED,
        ],
      },
    })
      .populate(
        "lostId",
        "intent title description lat lng status activeMatch createdBy",
      )
      .populate(
        "foundId",
        "intent title description lat lng status activeMatch createdBy",
      )
      .sort({ createdAt: -1 })
      .lean();
  }

  async getById(ticketId, actor) {
    const ticket = await Ticket.findById(ticketId)
      .populate(
        "lostId",
        "intent title description lat lng status activeMatch createdBy",
      )
      .populate(
        "foundId",
        "intent title description lat lng status activeMatch createdBy",
      );

    if (!ticket) throw new NotFoundError("Ticket", ticketId);

    this.authorizeRead(ticket, actor);
    return ticket;
  }

  async accept(ticketId, actor) {
    const ticket = await this.loadTicketForOwner(ticketId, actor);

    this.assertTransition(ticket, [TICKET_STATUS.PROPOSED]);

    ticket.status = TICKET_STATUS.ACCEPTED;
    await ticket.save();

    await this.recordHistory(
      ticket,
      ticket.lostId,
      ticket.foundId,
      MATCH_HISTORY_EVENTS.ACCEPTED,
      actor,
      {
        fromStatus: TICKET_STATUS.PROPOSED,
        toStatus: TICKET_STATUS.ACCEPTED,
      },
    );

    await Post.updateMany(
      { _id: { $in: [ticket.lostId._id, ticket.foundId._id] } },
      {
        $set: {
          status: POST_STATUS.MATCHED,
          activeMatch: ticket._id,
        },
      },
    );

    // Notify users about the accepted ticket
    await Promise.all([
      notificationService.notifyTicketEvent({
        recipient: ticket.lostId.createdBy,
        type: "MATCH_ACCEPTED",
        title: "Match accepted",
        message: "The match has been accepted.",
        ticketId: ticket._id,
      }),
      notificationService.notifyTicketEvent({
        recipient: ticket.foundId.createdBy,
        type: "MATCH_ACCEPTED",
        title: "Match accepted",
        message: "The match has been accepted.",
        ticketId: ticket._id,
      }),
    ]);

    return ticket;
  }

  async refuse(ticketId, actor) {
    const ticket = await this.loadTicketForOwner(ticketId, actor);

    this.assertTransition(ticket, [
      TICKET_STATUS.PROPOSED,
      TICKET_STATUS.ACCEPTED,
    ]);

    const priorStatus = ticket.status; // Capture prior status

    ticket.status = TICKET_STATUS.REFUSED;
    await ticket.save();

    await this.recordHistory(
      ticket,
      ticket.lostId,
      ticket.foundId,
      MATCH_HISTORY_EVENTS.REFUSED,
      actor,
      {
        fromStatus: priorStatus, // Use captured prior status
        toStatus: TICKET_STATUS.REFUSED,
        details: {},
      },
    );

    await this.releasePostsIfUnused(ticket);

    // Notify users about the refused ticket
    await Promise.all([
      notificationService.notifyTicketEvent({
        recipient: ticket.lostId.createdBy,
        type: "MATCH_REFUSED",
        title: "Match refused",
        message: "The match has been refused.",
        ticketId: ticket._id,
      }),
      notificationService.notifyTicketEvent({
        recipient: ticket.foundId.createdBy,
        type: "MATCH_REFUSED",
        title: "Match refused",
        message: "The match has been refused.",
        ticketId: ticket._id,
      }),
    ]);

    return ticket;
  }

  async releasePostsIfUnused(ticket) {
    const postIds = [ticket.lostId._id, ticket.foundId._id];

    for (const postId of postIds) {
      const competingTicket = await Ticket.exists({
        _id: { $ne: ticket._id },
        status: {
          $in: [TICKET_STATUS.PROPOSED, TICKET_STATUS.ACCEPTED],
        },
        $or: [{ lostId: postId }, { foundId: postId }],
      });

      if (!competingTicket) {
        await Post.updateOne(
          { _id: postId },
          {
            $set: {
              status: POST_STATUS.ACTIVE,
              activeMatch: null,
            },
          },
        );
      }
    }
  }

  assertTransition(ticket, allowedStatuses) {
    if (!allowedStatuses.includes(ticket.status)) {
      throw new ConflictError(
        { status: ticket.status },
        `Cannot change a ${ticket.status.toLowerCase()} match.`,
      );
    }
  }

  authorizeRead(ticket, actor) {
    const canRead =
      isStaff(actor) ||
      this.isPostOwner(ticket.lostId, actor) ||
      this.isPostOwner(ticket.foundId, actor);

    if (!canRead) throw new AuthorizationError();
  }

  isPostOwner(post, actor) {
    return post.createdBy.toString() === actor._id.toString();
  }

  async loadTicketForOwner(ticketId, actor) {
    const ticket = await Ticket.findById(ticketId)
      .populate("lostId", "_id status activeMatch createdBy")
      .populate("foundId", "_id status activeMatch createdBy");

    if (!ticket) throw new NotFoundError("Ticket", ticketId);

    if (
      !this.isPostOwner(ticket.lostId, actor) &&
      !this.isPostOwner(ticket.foundId, actor)
    ) {
      throw new AuthorizationError();
    }

    return ticket;
  }

  listHistoryForTicket(ticketId, filters) {
    return this.history.listForTicket(ticketId, filters);
  }

  listHistoryForPost(postId, filters) {
    return this.history.listForPost(postId, filters);
  }

  listHistory(filters) {
    return this.history.listAll(filters);
  }
}
