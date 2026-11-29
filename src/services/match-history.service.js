import MatchHistory from "../models/MatchHistory.js";

const populateActor = (query) =>
  query.populate("actor", "firstName lastName role");

export class MatchHistoryService {
  async record({
    ticket,
    lostPost,
    foundPost,
    actor = null,
    eventType,
    fromStatus = null,
    toStatus = null,
    details = null,
  }) {
    return MatchHistory.create({
      ticket: ticket._id,
      lostPost: lostPost._id,
      foundPost: foundPost._id,
      actor: actor?._id ?? null,
      actorRole: actor?.role ?? "SYSTEM",
      eventType,
      fromStatus,
      toStatus,
      details,
    });
  }

  listForTicket(ticketId, { page = 1, limit = 20 } = {}) {
    const skip = (page - 1) * limit;

    return populateActor(
      MatchHistory.find({ ticket: ticketId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ).lean();
  }

  listForPost(postId, { page = 1, limit = 20 } = {}) {
    const skip = (page - 1) * limit;

    return populateActor(
      MatchHistory.find({ $or: [{ lostPost: postId }, { foundPost: postId }] })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ).lean();
  }

  listAll({ page = 1, limit = 20 } = {}) {
    const skip = (page - 1) * limit;

    return populateActor(
      MatchHistory.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    ).lean();
  }
}
