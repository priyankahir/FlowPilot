import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../../config/env.js";
import { USER_ROLES, type UserRole } from "../users/user.model.js";

export const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000;

const ALGORITHM = "HS256";
const ISSUER = "flowpilot";

const payloadSchema = z.object({
  sub: z.string(),
  role: z.enum(USER_ROLES),
});

export type AuthContext = { userId: string; role: UserRole };

export const signAccessToken = ({ userId, role }: AuthContext): string =>
  jwt.sign({ role }, env.JWT_ACCESS_SECRET, {
    algorithm: ALGORITHM,
    issuer: ISSUER,
    subject: userId,
    expiresIn: ACCESS_TOKEN_TTL_MS / 1000,
  });

export function verifyAccessToken(token: string): AuthContext | undefined {
  try {
    const payload = payloadSchema.parse(
      jwt.verify(token, env.JWT_ACCESS_SECRET, {
        algorithms: [ALGORITHM],
        issuer: ISSUER,
      }),
    );
    return { userId: payload.sub, role: payload.role };
  } catch {
    return undefined;
  }
}
