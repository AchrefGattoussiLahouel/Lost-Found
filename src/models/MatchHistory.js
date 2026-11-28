import mongoose from "mongoose";
import { MATCH_HISTORY_EVENTS } from "../constants/match-history.js";

const { Schema } = mongoose;

const MatchHistorySchema = new Schema(
  {
    ticket: { type: Schema.Types.ObjectId, ref: "Ticket", required: true },
    lostPost: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    foundPost: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", default: null },
    actorRole: { type: String, default: null },
    eventType: {
      type: String,
      enum: Object.values(MATCH_HISTORY_EVENTS),
      required: true,
    },
    fromStatus: { type: String, default: null },
    toStatus: { type: String, default: null },
    details: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

MatchHistorySchema.index({ ticket: 1, createdAt: -1 });
MatchHistorySchema.index({ lostPost: 1, createdAt: -1 });
MatchHistorySchema.index({ foundPost: 1, createdAt: -1 });

export default mongoose.model("MatchHistory", MatchHistorySchema);
