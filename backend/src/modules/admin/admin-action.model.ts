import mongoose, { Schema, type Types } from "mongoose";

const ADMIN_ACTIONS = [
  "user_invited",
  "user_activated",
  "user_deactivated",
  "admin_added",
  "admin_removed",
  "plan_changed",
  "user_signed_out",
  "website_paused",
  "website_resumed",
  "audit_started",
] as const;
export type AdminActionType = (typeof ADMIN_ACTIONS)[number];

export type AdminAction = {
  adminId: Types.ObjectId;
  userId: Types.ObjectId;
  action: AdminActionType;
  detail?: string;
  createdAt: Date;
};

const adminActionSchema = new Schema<AdminAction>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, enum: ADMIN_ACTIONS, required: true },
    detail: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

adminActionSchema.index({ createdAt: -1 });
adminActionSchema.index({ userId: 1, createdAt: -1 });

export const AdminActionModel = mongoose.model<AdminAction>(
  "AdminAction",
  adminActionSchema,
);
