import type { ClientSession } from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { type UserDocument, UserModel, type UserRole } from "./user.model.js";
import type { UpdateProfileInput } from "./user.validation.js";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export const toPublicUser = (user: UserDocument): PublicUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const accountUnavailable = () =>
  new AppError(401, ErrorCode.UNAUTHENTICATED, "Please sign in");

/** Access tokens outlive a deactivation, so the account is checked again here. */
export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await UserModel.findOne({ _id: userId, isActive: true });
  if (!user) throw accountUnavailable();
  return toPublicUser(user);
}

export const isActiveUser = async (userId: string): Promise<boolean> =>
  (await UserModel.exists({ _id: userId, isActive: true })) !== null;

/**
 * Makes transactions for the same user run one after another: MongoDB lets only
 * one of them change this document, and the others start again afterwards.
 */
export async function lockUser(
  userId: string,
  session: ClientSession,
): Promise<void> {
  const { matchedCount } = await UserModel.updateOne(
    { _id: userId, isActive: true },
    { $inc: { lockCount: 1 } },
    { session, timestamps: false },
  );
  if (matchedCount === 0) throw accountUnavailable();
}

export async function updateProfile(
  userId: string,
  { name }: UpdateProfileInput,
): Promise<PublicUser> {
  const user = await UserModel.findOneAndUpdate(
    { _id: userId, isActive: true },
    { name },
    { returnDocument: "after" },
  );
  if (!user) throw accountUnavailable();
  return toPublicUser(user);
}
