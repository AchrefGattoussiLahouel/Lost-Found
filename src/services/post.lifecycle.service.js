import Post from "../models/post.js";
import events from "../utils/events.js";
import {
  POST_STATUS as S,
  CLOSE_REASONS as R,
  CUSTODY_STATE as C,
  DEPOSIT_REASONS as D,
  INTENTS,
  DEPOSIT_WINDOW_MINUTES,
  EVENTS,
} from "../constants/post.js";

const MINUTE = 60 * 1000;
const inMinutes = (from, minutes) =>
  new Date(from.getTime() + minutes * MINUTE);


const applyUpdate = async (filter, update) => {
  const posts = await Post.find(filter).select("_id user");
  if (!posts.length) return [];
  await Post.updateMany(
    { _id: { $in: posts.map((p) => p._id) }, ...filter },
    update,
  );
  return posts;
};


const requireDeposit = async () => {
  const now = new Date();
  const posts = await applyUpdate(
    {
      intent: INTENTS.FOUND,
      status: S.ACTIVE,
      activeMatch: null, 
      "custody.state": C.WITH_FINDER,
      "custody.depositDeadline": { $lt: now },
    },
    {
      "custody.state": C.DEPOSIT_REQUIRED,
      "custody.depositReason": D.DEADLINE_PASSED,
      "custody.depositRequiredAt": now,
      "custody.depositDeadline": inMinutes(now, DEPOSIT_WINDOW_MINUTES), 
    },
  );

  for (const p of posts) {
    events.emit(EVENTS.DEPOSIT_REQUIRED, {
      postId: p._id,
      userId: p.user,
      reason: D.DEADLINE_PASSED,
    });
  }
  return posts.length;
};


const flagOverdue = async () => {
  const posts = await applyUpdate(
    {
      "custody.state": C.DEPOSIT_REQUIRED,
      "custody.depositDeadline": { $lt: new Date() },
      "custody.isOverdue": false,
    },
    { "custody.isOverdue": true },
  );

  for (const p of posts) {
    events.emit(EVENTS.OVERDUE, { postId: p._id, userId: p.user });
  }
  return posts.length;
};


const expireOutdated = async () => {
  const now = new Date();
  const posts = await applyUpdate(
    {
      status: S.ACTIVE,
      activeMatch: null,
      expiresAt: { $lt: now },
      "custody.state": { $nin: [C.AT_OFFICE, C.OFFICE_PENDING] },
    },
    { status: S.CLOSED, closeReason: R.EXPIRED, closedAt: now },
  );

  for (const p of posts) {
    events.emit(EVENTS.CLOSED, {
      postId: p._id,
      wasMatched: false,
      ticketId: null,
    });
  }
  return posts.length;
};

export default { requireDeposit, flagOverdue, expireOutdated };
