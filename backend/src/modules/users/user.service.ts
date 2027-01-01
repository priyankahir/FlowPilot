import type { ClientSession } from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { isDuplicateKeyError } from "../../database/isDuplicateKeyError.js";
import { AppError } from "../../utils/AppError.js";
import {
  type User,
  type UserDocument,
  UserModel,
  type UserRole,
} from "./user.model.js";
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

export async function createUser(
  details: Pick<User, "name" | "email" | "passwordHash"> & { role?: UserRole },
  session?: ClientSession,
): Promise<UserDocument> {
  try {
    const user = new UserModel(details);
    return await user.save({ session });
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const message = "An account with this email already exists";
    throw new AppError(409, ErrorCode.EMAIL_TAKEN, message, {
      email: [message],
    });
  }
}

const accountUnavailable = () =>
  new AppError(401, ErrorCode.UNAUTHENTICATED, "Please sign in");

export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await UserModel.findOne({ _id: userId, isActive: true });
  if (!user) throw accountUnavailable();
  return toPublicUser(user);
}

export const isActiveUser = async (userId: string): Promise<boolean> =>
  (await UserModel.exists({ _id: userId, isActive: true })) !== null;

export async function isAdmin(
  userId: string,
  session: ClientSession | null = null,
): Promise<boolean> {
  const admin = { _id: userId, role: "admin", isActive: true } as const;
  return (await UserModel.exists(admin).session(session)) !== null;
}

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
