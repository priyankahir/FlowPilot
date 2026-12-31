import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const app = createApp();

describe("app", () => {
  it("reports degraded with 503 while the database is not connected", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({
      data: { status: "degraded", database: "down" },
    });
  });

  it("answers unknown routes with the standard failure body", async () => {
    const res = await request(app).get("/api/v1/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      code: "NOT_FOUND",
      message: "Resource not found",
    });
  });

  it("rejects malformed JSON as a client error", async () => {
    const res = await request(app)
      .post("/api/v1/health")
      .set("Origin", "http://localhost:3000")
      .set("Content-Type", "application/json")
      .send("{oops");
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: "MALFORMED_REQUEST" });
  });

  it("sets security headers and a request id", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-request-id"]).toMatch(/^[\da-f-]{36}$/);
  });
});
