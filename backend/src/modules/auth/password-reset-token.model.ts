import mongoose, { Schema, type Types } from "mongoose";

export type PasswordResetToken = {
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
};

const passwordResetTokenSchema = new Schema<PasswordResetToken>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true },
);

export const PasswordResetTokenModel = mongoose.model<PasswordResetToken>(
  "PasswordResetToken",
  passwordResetTokenSchema,
);
