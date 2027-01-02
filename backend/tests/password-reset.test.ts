import { expect, it, vi } from "vitest";
import { sendPasswordResetEmail } from "../src/integrations/email/email.service.js";
import { PasswordResetTokenModel } from "../src/modules/auth/password-reset-token.model.js";
import { UserModel } from "../src/modules/users/user.model.js";
import {
  PASSWORD,
  post,
  signUp,
  uniqueEmail,
  useDatabase,
} from "./helpers/api.js";

vi.mock("../src/integrations/email/email.service.js", () => ({
  sendPasswordResetEmail: vi.fn(() => Promise.resolve()),
}));
const sentEmails = vi.mocked(sendPasswordResetEmail).mock;

const NEW_PASSWORD = "Another-horse-2";

useDatabase();

/** Requests a reset and returns the token from the link in the log. */
async function requestToken(email: string): Promise<string> {
  const alreadySent = sentEmails.calls.length;
  await post("/auth/forgot-password", { email });
  return vi.waitFor(
    () => {
      const [to, url] = sentEmails.calls[alreadySent] ?? [];
      if (to !== email || !url) throw new Error("No email yet");
      return new URL(url).searchParams.get("token") ?? "";
    },
    { timeout: 10_000 },
  );
}

it("gives the same answer whether or not the account exists", async () => {
  const { email } = await signUp();
  const known = await post("/auth/forgot-password", { email });
  const unknown = await post("/auth/forgot-password", { email: uniqueEmail() });
  expect(known.status).toBe(200);
  expect(unknown.body).toEqual(known.body);
  await vi.waitFor(() => expect(sentEmails.calls.at(-1)?.[0]).toBe(email), {
    timeout: 10_000,
  });
});

it("stops a flood of emails, also for an unknown address", async () => {
  const email = uniqueEmail();
  for (let sent = 0; sent < 3; sent++) {
    const response = await post("/auth/forgot-password", { email });
    expect(response.status).toBe(200);
  }
  const response = await post("/auth/forgot-password", { email });
  expect(response.status).toBe(429);
});

it("changes the password once and signs out every device", async () => {
  const { client, email } = await signUp();
  const token = await requestToken(email);

  const reset = { token, password: NEW_PASSWORD };
  expect((await post("/auth/reset-password", reset)).status).toBe(200);

  expect((await post("/auth/refresh", {}, client)).status).toBe(401);
  const [oldPassword, newPassword, reused] = await Promise.all([
    post("/auth/login", { email, password: PASSWORD }),
    post("/auth/login", { email, password: NEW_PASSWORD }),
    post("/auth/reset-password", reset),
  ]);
  expect(oldPassword.status).toBe(401);
  expect(newPassword.status).toBe(200);
  expect(reused.status).toBe(400);
  expect(reused.body).toMatchObject({ code: "INVALID_RESET_TOKEN" });
});

it("rejects an expired link and leaves the password alone", async () => {
  const { email } = await signUp();
  const token = await requestToken(email);
  const user = await UserModel.findOne({ email });
  await PasswordResetTokenModel.updateOne(
    { userId: user?._id },
    { expiresAt: new Date(Date.now() - 1000) },
  );

  const response = await post("/auth/reset-password", {
    token,
    password: NEW_PASSWORD,
  });

  expect(response.status).toBe(400);
  const login = await post("/auth/login", { email, password: PASSWORD });
  expect(login.status).toBe(200);
});

it("makes earlier links useless when a new one is requested", async () => {
  const { email } = await signUp();
  const first = await requestToken(email);
  await requestToken(email);
  const response = await post("/auth/reset-password", {
    token: first,
    password: NEW_PASSWORD,
  });
  expect(response.status).toBe(400);
});
