import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { sendPasswordResetEmail } from "../src/integrations/email/email.service.js";

const { API_KEY, PORT } = vi.hoisted(() => ({
  API_KEY: "xkeysib-test",
  PORT: 47_312,
}));

vi.mock("../src/integrations/email/index.js", async () => {
  const { createBrevoSender } =
    await import("../src/integrations/email/brevo-sender.js");
  return {
    sendEmail: createBrevoSender(
      API_KEY,
      "hello@flowpilot.test",
      `http://127.0.0.1:${PORT}`,
    ),
  };
});

const LINK = "https://flowpilot.test/reset-password?token=secret-token";

/** Answers like the email API of Brevo. */
let brevo: Server;
let received: { url?: string; key?: unknown; body?: unknown }[] = [];
let answer = { status: 201, body: {} };

beforeAll(async () => {
  brevo = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      received.push({
        url: req.url,
        key: req.headers["api-key"],
        body: JSON.parse(Buffer.concat(chunks).toString()),
      });
      res.writeHead(answer.status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(answer.body));
    });
  });
  await new Promise<void>((resolve) =>
    brevo.listen(PORT, "127.0.0.1", resolve),
  );
});
afterAll(() => {
  brevo.close();
});
beforeEach(() => {
  received = [];
  answer = { status: 201, body: { messageId: "<1@relay.test>" } };
});

it("sends the reset link to its owner only", async () => {
  await sendPasswordResetEmail("asha@example.com", LINK);
  expect(received).toEqual([
    {
      url: "/smtp/email",
      key: API_KEY,
      body: {
        sender: { name: "FlowPilot", email: "hello@flowpilot.test" },
        to: [{ email: "asha@example.com" }],
        subject: "Choose a new password for FlowPilot",
        htmlContent: expect.stringContaining(`href="${LINK}"`) as string,
      },
    },
  ]);
});

it("says why an email was refused, without the key or the link", async () => {
  answer = {
    status: 401,
    body: { code: "unauthorized", message: "Key not found" },
  };
  const error: unknown = await sendPasswordResetEmail(
    "asha@example.com",
    LINK,
  ).catch((reason: unknown) => reason);
  expect(error).toMatchObject({
    message: "Status 401: unauthorized, Key not found",
  });
  expect(JSON.stringify(error, Object.getOwnPropertyNames(error))).not.toMatch(
    /xkeysib|secret-token/,
  );
});
