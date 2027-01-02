/**
 * The API and the worker for the browser tests in frontend/e2e, with one admin.
 * They get a database of their own next to the one of TEST_MONGODB_URI, or a
 * temporary one. Nothing in it is deleted: every test creates what it needs.
 */
import { randomBytes } from "node:crypto";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { readConfiguredUri } from "../tests/helpers/globalSetup.js";
import { startFakeGemini } from "./fake-gemini.js";

const DATABASE = "flowpilot_e2e_test";

async function getDatabaseUri(): Promise<string> {
  const configuredUri = readConfiguredUri();
  if (configuredUri) {
    return configuredUri.replace(/(?<=[^/]\/)[^/?]+(?=\?|$)/, DATABASE);
  }
  const server = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  return server.getUri(DATABASE);
}

const { E2E_ADMIN_EMAIL: email, E2E_ADMIN_PASSWORD: password } = process.env;
if (!email || !password) throw new Error("Start it with `yarn e2e`");

const createSecret = () => randomBytes(48).toString("base64url");
Object.assign(process.env, {
  NODE_ENV: "test",
  LOG_LEVEL: "warn",
  MONGODB_URI: await getDatabaseUri(),
  JWT_ACCESS_SECRET: createSecret(),
  PAYMENT_KEY_SECRET: createSecret(),
  PAYMENT_WEBHOOK_SECRET: createSecret(),
  RATE_LIMIT_PER_MINUTE: "10000",
  AUTH_RATE_LIMIT_PER_15_MINUTES: "10000",
  // The browser tests pay at the simulated checkout.
  RAZORPAY_KEY_ID: "",
  RAZORPAY_KEY_SECRET: "",
  BREVO_API_KEY: "",
  EMAIL_FROM: "",
  GEMINI_API_KEY: "test",
  GEMINI_BASE_URL: await startFakeGemini(),
});

// Loaded only now, because they read the environment at once.
const { connectDatabase } = await import("../src/database/connection.js");
const { hashPassword } = await import("../src/modules/auth/password.js");
const { UserModel } = await import("../src/modules/users/user.model.js");

await connectDatabase();
await UserModel.updateOne(
  { email },
  {
    name: "E2E Admin",
    role: "admin",
    passwordHash: await hashPassword(password),
    isActive: true,
  },
  { upsert: true, runValidators: true },
);
await import("../src/worker.js");
await import("../src/server.js");
