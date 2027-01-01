import type { ClientSession, Types } from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { createPasswordLink } from "../auth/password-reset.service.js";
import { UserModel } from "../users/user.model.js";
import { createUser } from "../users/user.service.js";
import { recordAction } from "./admin-action.service.js";
import type { InviteUserInput } from "./admin.validation.js";
import { changeAsAdmin } from "./change-user.service.js";
import { userNotFound } from "./user-admin.service.js";

const INVITATION_TTL_MS = 24 * 60 * 60 * 1000;

export type Invitation = { userId: string; url: string; expiresAt: Date };

async function createInvitation(
  userId: Types.ObjectId,
  session: ClientSession,
): Promise<Invitation> {
  const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);
  const link = await createPasswordLink(userId, expiresAt, session);
  link.searchParams.set("invited", "true");
  return { userId: userId.toString(), url: link.href, expiresAt };
}

export const inviteUser = (
  adminId: string,
  input: InviteUserInput,
): Promise<Invitation> =>
  changeAsAdmin(adminId, async (session) => {
    const user = await createUser(input, session);
    await recordAction(
      { adminId, userId: user.id, action: "user_invited", detail: user.role },
      session,
    );
    return createInvitation(user._id, session);
  });

/** Only before the first password. Otherwise an admin could take over any account. */
export const renewInvitation = (
  adminId: string,
  userId: string,
): Promise<Invitation> =>
  changeAsAdmin(adminId, async (session) => {
    const user = await UserModel.findById(userId)
      .select("+passwordHash")
      .session(session);
    if (!user) throw userNotFound();
    if (user.passwordHash) {
      throw new AppError(
        409,
        ErrorCode.ALREADY_JOINED,
        "This user has already chosen a password",
      );
    }
    return createInvitation(user._id, session);
  });
