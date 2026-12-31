import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { authenticate, requireRole } from "../src/middleware/authenticate.js";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { createGlobalRateLimiter } from "../src/middleware/rateLimiter.js";
import { validateBody } from "../src/middleware/validateRequest.js";
import { signAccessToken } from "../src/modules/auth/access-token.js";
import type { UserRole } from "../src/modules/users/user.model.js";

describe("validateBody", () => {
  const app = express()
    .use(express.json())
    .post(
      "/",
      validateBody(z.object({ email: z.email().toLowerCase() })),
      (req, res) => {
        res.json(req.body);
      },
    )
    .use(errorHandler);

  it("passes on the parsed body without unknown fields", async () => {
    const res = await request(app)
      .post("/")
      .send({ email: "A@Example.com", role: "admin" });
    expect(res.body).toEqual({ email: "a@example.com" });
  });

  it("answers 422 with messages keyed by field", async () => {
    const res = await request(app).post("/").send({ email: "nope" });
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      code: "VALIDATION_FAILED",
      error: { email: [expect.any(String)] },
    });
  });
});

describe("errorHandler", () => {
  it("hides the details of unexpected errors", async () => {
    const app = express()
      .get("/", () => {
        throw new Error("password=hunter2");
      })
      .use(errorHandler);
    const res = await request(app).get("/");
    expect(res.status).toBe(500);
    expect(res.text).not.toContain("hunter2");
  });
});

describe("global rate limiter", () => {
  it("answers 429 once the limit is exceeded", async () => {
    const app = express()
      .use(createGlobalRateLimiter(1))
      .get("/", (_req, res) => {
        res.sendStatus(204);
      })
      .use(errorHandler);
    expect((await request(app).get("/")).status).toBe(204);
    const limited = await request(app).get("/");
    expect(limited.status).toBe(429);
    expect(limited.body).toMatchObject({ code: "RATE_LIMITED" });
  });
});

describe("requireRole", () => {
  const app = express()
    .use(cookieParser())
    .get("/", authenticate, requireRole("admin"), (_req, res) => {
      res.sendStatus(204);
    })
    .use(errorHandler);

  it.each<[UserRole, number]>([
    ["admin", 204],
    ["user", 403],
  ])("answers a signed-in %s with %i", async (role, status) => {
    const token = signAccessToken({ userId: "1", role });
    const res = await request(app).get("/").set("Cookie", `fp_access=${token}`);
    expect(res.status).toBe(status);
  });
});
