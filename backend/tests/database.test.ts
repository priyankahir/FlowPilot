import request from "supertest";
import { expect, it } from "vitest";
import { app, useDatabase } from "./helpers/api.js";

useDatabase();

it("reports healthy when MongoDB answers a ping", async () => {
  const res = await request(app).get("/api/v1/health");
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ data: { status: "ok", database: "up" } });
});
