/** Creates or resets the demo accounts. Run with `yarn seed`. */
import { env } from "../src/config/env.js";
import { logger } from "../src/config/logger.js";
import {
  connectDatabase,
  disconnectDatabase,
} from "../src/database/connection.js";
import { hashPassword } from "../src/modules/auth/password.js";
import { UserModel } from "../src/modules/users/user.model.js";

const password = process.env.SEED_PASSWORD;
if (env.NODE_ENV === "production") {
  throw new Error("Demo accounts must not be created in production");
}
if (!password) {
  throw new Error("Set SEED_PASSWORD in backend/.env first");
}

const accounts = [
  { name: "Demo User", email: "demo@flowpilot.test", role: "user" },
  { name: "Demo Admin", email: "admin@flowpilot.test", role: "admin" },
] as const;

await connectDatabase();
const passwordHash = await hashPassword(password);
for (const { email, ...details } of accounts) {
  await UserModel.updateOne(
    { email },
    { ...details, passwordHash, isActive: true },
    { upsert: true, runValidators: true },
  );
  logger.info(`Ready: ${email} (password: SEED_PASSWORD in backend/.env)`);
}
await disconnectDatabase();
