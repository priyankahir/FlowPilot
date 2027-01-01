import mongoose, { type HydratedDocument, Schema } from "mongoose";

export const USER_ROLES = ["user", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export type User = {
  name: string;
  /** Always lowercase, so the unique index is case-insensitive. */
  email: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  /** Changed by lockUser and never read. */
  lockCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type UserDocument = HydratedDocument<User>;

const userSchema = new Schema<User>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    // Excluded by default so that no query can leak it by accident.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: "user" },
    isActive: { type: Boolean, default: true },
    lockCount: { type: Number, default: 0, select: false },
  },
  { timestamps: true },
);

userSchema.index({ createdAt: -1 });

export const UserModel = mongoose.model<User>("User", userSchema);
