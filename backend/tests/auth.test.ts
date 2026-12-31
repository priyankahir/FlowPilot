import request from "supertest";
import { describe, expect, it } from "vitest";
import { RefreshSessionModel } from "../src/modules/auth/refresh-session.model.js";
import { UserModel } from "../src/modules/users/user.model.js";
import {
  app,
  getCookie,
  ORIGIN,
  PASSWORD,
  post,
  signUp,
  uniqueEmail,
  useDatabase,
} from "./helpers/api.js";

useDatabase();

const refreshWith = (cookie: string) =>
  request(app)
    .post("/api/v1/auth/refresh")
    .set("Origin", ORIGIN)
    .set("Cookie", cookie.split(";")[0] ?? "");

describe("registration", () => {
  it("creates an account, signs in and never returns the password", async () => {
    const { client, email, response } = await signUp();

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      data: { email, name: "Test User", role: "user" },
    });
    expect(response.text).not.toMatch(/password/i);
    expect((await client.get("/api/v1/users/me")).status).toBe(200);
  });

  it("stores a bcrypt hash, not the password", async () => {
    const { email } = await signUp();
    const user = await UserModel.findOne({ email }).select("+passwordHash");
    expect(user?.passwordHash).toMatch(/^\$2b\$12\$/);
  });

  it("keeps tokens away from scripts and limits where the refresh token is sent", async () => {
    const { response } = await signUp();
    expect(getCookie(response, "fp_access")).toMatch(/HttpOnly; SameSite=Lax/);
    expect(getCookie(response, "fp_refresh")).toMatch(
      /Path=\/api\/v1\/auth;.*HttpOnly; SameSite=Lax/,
    );
  });

  it("ignores a role chosen by the client", async () => {
    const response = await post("/auth/register", {
      name: "Mallory",
      email: uniqueEmail(),
      password: PASSWORD,
      role: "admin",
    });
    expect(response.body).toMatchObject({ data: { role: "user" } });
  });

  it("rejects an email that is already used, whatever its letter case", async () => {
    const { email } = await signUp();
    const response = await post("/auth/register", {
      name: "Copy",
      email: email.toUpperCase(),
      password: PASSWORD,
    });
    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: "EMAIL_TAKEN" });
  });

  it("creates one account when the same email registers twice at once", async () => {
    const body = { name: "Twin", email: uniqueEmail(), password: PASSWORD };
    const responses = await Promise.all([
      post("/auth/register", body),
      post("/auth/register", body),
    ]);
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it.each([
    "Short1",
    "nouppercase1",
    "NOLOWERCASE1",
    "NoNumbersHere",
    `Aa1${"x".repeat(70)}`,
  ])("rejects the password %s", async (password) => {
    const response = await post("/auth/register", {
      name: "Test",
      email: uniqueEmail(),
      password,
    });
    expect(response.status).toBe(422);
    expect(response.body).toHaveProperty("error.password");
  });
});

describe("login", () => {
  it("signs in with the right password", async () => {
    const { email } = await signUp();
    const response = await post("/auth/login", { email, password: PASSWORD });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ data: { email } });
  });

  it("gives the same answer for a wrong password, unknown email and disabled account", async () => {
    const { email } = await signUp();
    const disabled = await signUp();
    await UserModel.updateOne({ email: disabled.email }, { isActive: false });

    const responses = await Promise.all([
      post("/auth/login", { email, password: "Wrong-password-1" }),
      post("/auth/login", { email: uniqueEmail(), password: PASSWORD }),
      post("/auth/login", { email: disabled.email, password: PASSWORD }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
      expect(response.body).toEqual(responses[0].body);
    }
  });

  it("rejects query operators in place of text", async () => {
    const response = await post("/auth/login", {
      email: { $gt: "" },
      password: { $gt: "" },
    });
    expect(response.status).toBe(422);
  });
});

describe("protected endpoints", () => {
  it("require a valid access token", async () => {
    const anonymous = await request(app).get("/api/v1/users/me");
    const forged = await request(app)
      .get("/api/v1/users/me")
      .set("Cookie", "fp_access=not.a.token");
    expect([anonymous.status, forged.status]).toEqual([401, 401]);
  });

  it("stop working for a disabled account before its token expires", async () => {
    const { client, email } = await signUp();
    await UserModel.updateOne({ email }, { isActive: false });
    expect((await client.get("/api/v1/users/me")).status).toBe(401);
    expect((await post("/auth/refresh", {}, client)).status).toBe(401);
  });
});

describe("refresh", () => {
  it("replaces both tokens", async () => {
    const { client, response } = await signUp();
    const refreshed = await post("/auth/refresh", {}, client);
    expect(refreshed.status).toBe(200);
    expect(getCookie(refreshed, "fp_refresh")).not.toBe(
      getCookie(response, "fp_refresh"),
    );
    expect((await post("/auth/refresh", {}, client)).status).toBe(200);
  });

  it("lets exactly one of several simultaneous requests win, without ending the session", async () => {
    const { response } = await signUp();
    const cookie = getCookie(response, "fp_refresh");

    const results = await Promise.all([1, 2, 3].map(() => refreshWith(cookie)));

    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    const winner = results.find((r) => r.status === 200);
    if (!winner) throw new Error("No request succeeded");
    const next = await refreshWith(getCookie(winner, "fp_refresh"));
    expect(next.status).toBe(200);
  });

  it("ends the session when an old token is replayed", async () => {
    const { client, response } = await signUp();
    const stolen = getCookie(response, "fp_refresh");
    await post("/auth/refresh", {}, client);
    const sessionId = stolen.slice("fp_refresh=".length).split(".")[0];
    await RefreshSessionModel.updateOne(
      { _id: sessionId },
      { rotatedAt: new Date(Date.now() - 60_000) },
    );

    expect((await refreshWith(stolen)).status).toBe(401);
    expect((await post("/auth/refresh", {}, client)).status).toBe(401);
  });

  // A leftover access cookie would make the website redirect in circles.
  it.each(["fp_refresh=unknown.token", "fp_access=leftover"])(
    "clears both cookies when only %s is left",
    async (cookie) => {
      const response = await refreshWith(cookie);
      expect(response.status).toBe(401);
      expect(getCookie(response, "fp_refresh")).toMatch(/^fp_refresh=;/);
      expect(getCookie(response, "fp_access")).toMatch(/^fp_access=;/);
    },
  );
});

describe("logout", () => {
  it("ends the session on the server, not only in the browser", async () => {
    const { client, response } = await signUp();
    const kept = getCookie(response, "fp_refresh");

    expect((await post("/auth/logout", {}, client)).status).toBe(200);

    expect((await client.get("/api/v1/users/me")).status).toBe(401);
    expect((await refreshWith(kept)).status).toBe(401);
  });
});

describe("cross-site requests", () => {
  it.each([undefined, "https://evil.example"])(
    "are refused with origin %s",
    async (origin) => {
      const { client } = await signUp();
      const attempt = client.post("/api/v1/auth/logout");
      if (origin) attempt.set("Origin", origin);
      expect((await attempt).status).toBe(403);
      expect((await client.get("/api/v1/users/me")).status).toBe(200);
    },
  );
});

describe("sign-in limit", () => {
  it("locks an account's sign-in after ten failures without affecting others", async () => {
    const { email } = await signUp();
    const other = await signUp();
    await Promise.all(
      Array.from({ length: 10 }, () =>
        post("/auth/login", { email, password: "Wrong-password-1" }),
      ),
    );

    const locked = await post("/auth/login", { email, password: PASSWORD });
    expect(locked.status).toBe(429);
    const unaffected = await post("/auth/login", {
      email: other.email,
      password: PASSWORD,
    });
    expect(unaffected.status).toBe(200);
  });
});
