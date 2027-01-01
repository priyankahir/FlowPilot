import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createGeminiProvider } from "../src/integrations/ai/gemini-provider.js";

const KEY = "key-that-must-stay-secret";
const request = {
  instructions: "Help.",
  input: "{}",
  schema: { type: "object" },
};

let server: Server;
let answer: { status: number; body: unknown };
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
      res.writeHead(answer.status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(answer.body));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
});
afterAll(() => {
  server.close();
});

const generate = () =>
  createGeminiProvider(
    KEY,
    "some-model",
    `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
  ).generate(request);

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
