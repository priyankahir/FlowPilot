import { MongoMemoryServer } from "mongodb-memory-server-core";
import request from "supertest";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import {
  connectDatabase,
  disconnectDatabase,
} from "../src/database/connection.js";

let mongo: MongoMemoryServer | undefined;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri("flowpilot-test"));
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
});

it("reports healthy when MongoDB answers a ping", async () => {
  const res = await request(createApp()).get("/api/v1/health");
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ data: { status: "ok", database: "up" } });
});
