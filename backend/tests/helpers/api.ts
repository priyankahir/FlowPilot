import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, inject } from "vitest";
import { createApp } from "../../src/app.js";
import {
  connectDatabase,
  disconnectDatabase,
} from "../../src/database/connection.js";
import type { PaidPlanId } from "../../src/modules/subscriptions/plans.js";
import { SubscriptionModel } from "../../src/modules/subscriptions/subscription.model.js";

export const ORIGIN = "http://localhost:3000";
export const PASSWORD = "Correct-horse-1";

export const app = createApp();

export function useDatabase() {
  beforeAll(() => connectDatabase(inject("mongoUri")));
  afterAll(() => disconnectDatabase());
}

export const uniqueEmail = () => `${randomUUID()}@example.test`;

/** Posts like the website does. Pass a client from `request.agent(app)` to keep cookies. */
export const post = (
  path: string,
  body: object = {},
  client: Pick<ReturnType<typeof request>, "post"> = request(app),
) => client.post(`/api/v1${path}`).set("Origin", ORIGIN).send(body);

/** A browser-like client that is signed in to a new account. */
export async function signUp() {
  const client = request.agent(app);
  const email = uniqueEmail();
  const response = await post(
    "/auth/register",
    { name: "Test User", email, password: PASSWORD },
    client,
  );
  return { client, email, response };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Replaces the plan of a user. Without a plan, or in the past, that is Free. */
export async function setPlan(
  userId: string,
  plan?: PaidPlanId,
  endsInDays = 10,
) {
  await SubscriptionModel.deleteOne({ userId });
  if (!plan) return;
  await SubscriptionModel.create({
    userId,
    plan,
    currentPeriodStart: new Date(Date.now() - 20 * DAY_MS),
    currentPeriodEnd: new Date(Date.now() + endsInDays * DAY_MS),
  });
}

/** A signed-in user whose paid period ends in the given number of days. */
export async function signUpWithPlan(plan?: PaidPlanId, endsInDays?: number) {
  const { client, response } = await signUp();
  const userId = (response.body as { data: { id: string } }).data.id;
  await setPlan(userId, plan, endsInDays);
  return { client, userId };
}

/** The raw cookie pair, for replaying a token after the client has moved on. */
export function getCookie(
  response: { headers: Record<string, unknown> },
  name: string,
): string {
  const cookies = (response.headers["set-cookie"] ?? []) as string[];
  const cookie = cookies.find((value) => value.startsWith(`${name}=`));
  if (!cookie) throw new Error(`Response did not set ${name}`);
  return cookie;
}
