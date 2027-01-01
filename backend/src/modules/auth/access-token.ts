import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../../config/env.js";

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

const ALGORITHM = "HS256";
const ISSUER = "flowpilot";

const payloadSchema = z.object({ sub: z.string() });

/** Without the role, which can change while a token is still valid. */
export type AuthContext = { userId: string };

export const signAccessToken = ({ userId }: AuthContext): string =>
  jwt.sign({}, env.JWT_ACCESS_SECRET, {
    algorithm: ALGORITHM,
    issuer: ISSUER,
    subject: userId,
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
  });

export function verifyAccessToken(token: string): AuthContext | undefined {
  try {
    const payload = payloadSchema.parse(
      jwt.verify(token, env.JWT_ACCESS_SECRET, {
        algorithms: [ALGORITHM],
        issuer: ISSUER,
      }),
    );
    return { userId: payload.sub };
  } catch {
    return undefined;
  }
}
