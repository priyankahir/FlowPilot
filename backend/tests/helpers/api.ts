import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, inject } from "vitest";
import { createApp } from "../../src/app.js";
import {
  connectDatabase,
  disconnectDatabase,
} from "../../src/database/connection.js";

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
