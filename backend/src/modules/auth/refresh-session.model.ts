import mongoose, { Schema, type Types } from "mongoose";

/** One document per sign-in. Its token hash is replaced on every refresh. */
export type RefreshSession = {
  _id: string;
  userId: Types.ObjectId;
  tokenHash: string;
  previousTokenHash?: string;
  rotatedAt?: Date;
  revokedAt?: Date;
  expiresAt: Date;
  userAgent?: string;
  createdAt: Date;
};

const refreshSessionSchema = new Schema<RefreshSession>(
  {
    _id: { type: String, required: true },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: { type: String, required: true },
    previousTokenHash: String,
    rotatedAt: Date,
    revokedAt: Date,
    expiresAt: { type: Date, required: true, expires: 0 },
    userAgent: { type: String, maxlength: 300 },
  },
  { timestamps: true },
);

export const RefreshSessionModel = mongoose.model<RefreshSession>(
  "RefreshSession",
  refreshSessionSchema,
);
