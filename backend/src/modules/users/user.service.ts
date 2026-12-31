import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { type UserDocument, UserModel, type UserRole } from "./user.model.js";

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

/** Access tokens outlive a deactivation, so the account is checked again here. */
export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await UserModel.findOne({ _id: userId, isActive: true });
  if (!user) {
    throw new AppError(401, ErrorCode.UNAUTHENTICATED, "Please sign in");
  }
  return toPublicUser(user);
}
