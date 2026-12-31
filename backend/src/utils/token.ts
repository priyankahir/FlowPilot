import { createHash, randomBytes } from "node:crypto";

export const createRandomToken = (): string =>
  randomBytes(32).toString("base64url");

/** A fast hash is enough because the input is random, unlike a password. */
export const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");
