import { Readable } from "node:stream";
import { text as readAll } from "node:stream/consumers";
import { setTimeout as wait } from "node:timers/promises";
import axios, { type AxiosError } from "axios";
import { z } from "zod";
import { readLines } from "../../utils/readLines.js";
import {
  type AiAnswer,
  AiError,
  type AiProvider,
  type AiRequest,
} from "./ai-provider.js";

const TIMEOUT_MS = 60_000;
/** Somebody is waiting, and the proxy of Next.js gives up after 30 seconds of silence. */
const STREAM_TIMEOUT_MS = 28_000;
const RETRY_DELAY_MS = 1_500;
const MAX_OUTPUT_TOKENS = 16_384;
const TOO_MANY_REQUESTS = 429;

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({
            parts: z
              .array(z.object({ text: z.string().optional() }))
              .default([]),
          })
          .optional(),
        finishReason: z.string().optional(),
      }),
    )
    .default([]),
  modelVersion: z.string().optional(),
  usageMetadata: z
    .object({
      promptTokenCount: z.number().default(0),
      totalTokenCount: z.number().default(0),
    })
    .prefault({}),
});
type Response = z.infer<typeof responseSchema>;

const errorSchema = z.object({
  error: z.object({
    message: z.string().default(""),
    details: z
      .array(z.looseObject({ retryDelay: z.string().optional() }))
      .default([]),
  }),
});

function readRetryDelay(seconds: string | undefined): number | undefined {
  const delay = Number.parseFloat(seconds ?? "");
  return Number.isFinite(delay) ? delay * 1_000 : undefined;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Keeps the request out of the error, because its headers contain the key. */
async function toAiError({ response, code }: AxiosError): Promise<AiError> {
  if (!response) return new AiError(`No answer: ${code ?? "unknown"}`, true);

  const { status, data } = response;
  const body = data instanceof Readable ? parseJson(await readAll(data)) : data;
  const details = errorSchema.safeParse(body).data?.error;
  return new AiError(
    `Status ${status}: ${details?.message ?? "no details"}`,
    status === TOO_MANY_REQUESTS || status >= 500,
    readRetryDelay(
      details?.details.find(({ retryDelay }) => retryDelay)?.retryDelay,
    ),
  );
}

function parseResponse(data: unknown): Response {
  const response = responseSchema.safeParse(data);
  if (!response.success) throw new AiError("Unexpected answer", true);
  return response.data;
}

const readText = ({ candidates }: Response): string =>
  (candidates[0]?.content?.parts ?? []).map(({ text }) => text ?? "").join("");

const toAnswer = (
  text: string,
  { modelVersion, usageMetadata }: Response,
  model: string,
): AiAnswer => ({
  output: parseJson(text),
  model: modelVersion ?? model,
  inputTokens: usageMetadata.promptTokenCount,
  outputTokens: usageMetadata.totalTokenCount - usageMetadata.promptTokenCount,
});

const createBody = ({
  instructions,
  input,
  conversation = [],
  schema,
}: AiRequest) => ({
  systemInstruction: { parts: [{ text: instructions }] },
  contents: [
    { role: "user", parts: [{ text: input }] },
    ...conversation.map(({ role, text }) => ({
      role: role === "assistant" ? "model" : "user",
      parts: [{ text }],
    })),
  ],
  generationConfig: {
    responseMimeType: "application/json",
    responseJsonSchema: schema,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
  },
});

const brokeOff = () => new AiError("The answer broke off", true);

async function readStream(
  stream: Readable,
  onProgress: (textSoFar: string) => void,
): Promise<{ text: string; last: Response }> {
  let text = "";
  let last: Response | undefined;
  try {
    for await (const line of readLines(stream)) {
      if (!line.startsWith("data:")) continue;
      last = parseResponse(parseJson(line.slice("data:".length)));
      text += readText(last);
      onProgress(text);
    }
  } catch (error) {
    if (error instanceof AiError) throw error;
    throw brokeOff();
  }
  if (!last?.candidates[0]?.finishReason) throw brokeOff();
  return { text, last };
}

export const createGeminiProvider = (
  apiKey: string,
  model: string,
  baseUrl: string,
): AiProvider => {
  // In a header, so that the key never appears in an address.
  const headers = { "x-goog-api-key": apiKey };

  const post = async <T>(
    action: string,
    request: AiRequest,
    options: object,
  ): Promise<T> => {
    try {
      const { data } = await axios.post<T>(
        `${baseUrl}/${model}:${action}`,
        createBody(request),
        { headers, ...options },
      );
      return data;
    } catch (error) {
      throw axios.isAxiosError(error) ? await toAiError(error) : error;
    }
  };

  return {
    name: "gemini",

    async generate(request) {
      const response = parseResponse(
        await post("generateContent", request, { timeout: TIMEOUT_MS }),
      );
      return toAnswer(readText(response), response, model);
    },

    async stream(request, onProgress) {
      // Unlike a timeout, it also ends an answer that has started and then stops.
      const signal = AbortSignal.timeout(STREAM_TIMEOUT_MS);
      const attempt = async () => {
        const stream = await post<Readable>("streamGenerateContent", request, {
          params: { alt: "sse" },
          responseType: "stream",
          signal,
        });
        const { text, last } = await readStream(stream, onProgress);
        return toAnswer(text, last, model);
      };
      // Gemini is sometimes too busy for a moment. Background jobs come back
      // later, but here somebody is waiting.
      return attempt().catch(async (error: unknown) => {
        const isMomentary =
          error instanceof AiError &&
          error.isTemporary &&
          error.retryAfterMs === undefined;
        if (!isMomentary || signal.aborted) throw error;
        await wait(RETRY_DELAY_MS);
        return attempt();
      });
    },
  };
};
