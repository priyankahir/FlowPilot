import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { createGeminiProvider } from "../src/integrations/ai/gemini-provider.js";

const KEY = "key-that-must-stay-secret";
const request = {
  instructions: "Help.",
  input: "{}",
  schema: { type: "object" },
};

let server: Server;
/** A text is sent as it is, anything else as JSON. */
let answer: { status: number; body: unknown };
/** How many of the next requests find Gemini too busy. */
let busyTimes = 0;
let received: { url?: string; key?: unknown; body?: unknown };

beforeAll(async () => {
  server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      received = {
        url: req.url,
        key: req.headers["x-goog-api-key"],
        body: JSON.parse(Buffer.concat(chunks).toString()),
      };
      const { status, body } =
        busyTimes-- > 0
          ? { status: 503, body: { error: { message: "Busy" } } }
          : answer;
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(typeof body === "string" ? body : JSON.stringify(body));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
});
afterAll(() => {
  server.close();
});

const createProvider = () =>
  createGeminiProvider(
    KEY,
    "some-model",
    `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
  );
const generate = () => createProvider().generate(request);

it("sends the schema, keeps the key out of the address and reads the answer", async () => {
  answer = {
    status: 200,
    body: {
      candidates: [{ content: { parts: [{ text: '{"a":' }, { text: "1}" }] } }],
      modelVersion: "some-model-001",
      usageMetadata: { promptTokenCount: 100, totalTokenCount: 140 },
    },
  };
  expect(await generate()).toEqual({
    output: { a: 1 },
    model: "some-model-001",
    inputTokens: 100,
    outputTokens: 40,
  });
  expect(received.url).toBe("/some-model:generateContent");
  expect(received.key).toBe(KEY);
  expect(received.body).toMatchObject({
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: request.schema,
    },
  });
});

it("returns no output for a blocked or cut-off answer", async () => {
  answer = { status: 200, body: {} };
  expect((await generate()).output).toBeUndefined();
  answer.body = { candidates: [{ content: { parts: [{ text: '{"a":' }] } }] };
  expect((await generate()).output).toBeUndefined();
});

it("waits as long as Gemini asks when there were too many requests", async () => {
  answer = {
    status: 429,
    body: {
      error: {
        message: "Quota exceeded",
        details: [{ "@type": "Help" }, { retryDelay: "34s" }],
      },
    },
  };
  await expect(generate()).rejects.toMatchObject({
    isTemporary: true,
    retryAfterMs: 34_000,
  });
});

it.each([
  [503, true],
  [400, false],
  [403, false],
])("treats status %i as temporary: %s", async (status, isTemporary) => {
  answer = { status, body: { error: { message: "No" } } };
  const error: unknown = await generate().catch((reason: unknown) => reason);
  expect(error).toMatchObject({ isTemporary });
  // The log writes every field of an error.
  expect(JSON.stringify(error) + String(error)).not.toContain(KEY);
});

const piece = (text: string, finishReason?: string, details: object = {}) =>
  `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason }], ...details })}\r\n\r\n`;

it("reads an answer piece by piece and sends the conversation", async () => {
  answer = {
    status: 200,
    body:
      piece('{"a":"é') +
      piece('👟"}', "STOP", {
        modelVersion: "some-model-001",
        usageMetadata: { promptTokenCount: 100, totalTokenCount: 140 },
      }),
  };
  const onProgress = vi.fn();
  const result = await createProvider().stream(
    {
      ...request,
      conversation: [
        { role: "user", text: "One?" },
        { role: "assistant", text: "Yes." },
        { role: "user", text: "Two?" },
      ],
    },
    onProgress,
  );
  expect(onProgress.mock.calls).toEqual([['{"a":"é'], ['{"a":"é👟"}']]);
  expect(result).toEqual({
    output: { a: "é👟" },
    model: "some-model-001",
    inputTokens: 100,
    outputTokens: 40,
  });
  expect(received.url).toBe("/some-model:streamGenerateContent?alt=sse");
  expect(received.body).toMatchObject({
    contents: [
      { role: "user", parts: [{ text: "{}" }] },
      { role: "user", parts: [{ text: "One?" }] },
      { role: "model", parts: [{ text: "Yes." }] },
      { role: "user", parts: [{ text: "Two?" }] },
    ],
  });
});

it("asks once more when Gemini is busy, because somebody is waiting", async () => {
  const stream = () => createProvider().stream(request, vi.fn());
  answer = { status: 200, body: piece('{"a":1}', "STOP") };
  busyTimes = 1;
  expect((await stream()).output).toEqual({ a: 1 });
  busyTimes = 2;
  await expect(stream()).rejects.toThrow("Status 503: Busy");
});

it("does not take an answer that broke off for a whole one", async () => {
  answer = { status: 200, body: piece('{"a":1}') };
  await expect(createProvider().stream(request, vi.fn())).rejects.toMatchObject(
    {
      message: "The answer broke off",
      isTemporary: true,
    },
  );
});

it("explains why an answer in pieces failed", async () => {
  const stream = () => createProvider().stream(request, vi.fn());
  answer = {
    status: 429,
    body: {
      error: { message: "Quota exceeded", details: [{ retryDelay: "34s" }] },
    },
  };
  await expect(stream()).rejects.toMatchObject({
    message: "Status 429: Quota exceeded",
    isTemporary: true,
    retryAfterMs: 34_000,
  });

  answer = { status: 200, body: "" };
  await expect(stream()).rejects.toMatchObject({ isTemporary: true });
  answer.body = 'data: {"candidates":';
  await expect(stream()).rejects.toMatchObject({ isTemporary: true });
});
