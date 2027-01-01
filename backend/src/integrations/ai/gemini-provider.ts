import axios, { type AxiosError } from "axios";
import { z } from "zod";
import { type AiAnswer, AiError, type AiProvider } from "./ai-provider.js";

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const TIMEOUT_MS = 60_000;
const MAX_OUTPUT_TOKENS = 16_384;
const TOO_MANY_REQUESTS = 429;

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({ parts: z.array(z.object({ text: z.string().optional() })) })
          .optional(),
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

/** Gemini names the wait in the body, as in `"retryDelay": "34s"`. */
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

/** Keeps the request out of the error, because its headers contain the key. */
function toAiError({ response, code }: AxiosError): AiError {
  if (!response) return new AiError(`No answer: ${code ?? "unknown"}`, true);

  const { status } = response;
  const details = errorSchema.safeParse(response.data).data?.error;
  return new AiError(
    `Status ${status}: ${details?.message ?? "no details"}`,
    status === TOO_MANY_REQUESTS || status >= 500,
    readRetryDelay(
      details?.details.find(({ retryDelay }) => retryDelay)?.retryDelay,
    ),
  );
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function toAnswer(data: unknown, model: string): AiAnswer {
  const response = responseSchema.safeParse(data);
  if (!response.success) throw new AiError("Unexpected answer", true);

  const { candidates, modelVersion, usageMetadata } = response.data;
  const parts = candidates[0]?.content?.parts ?? [];
  return {
    output: parseJson(parts.map(({ text }) => text ?? "").join("")),
    model: modelVersion ?? model,
    inputTokens: usageMetadata.promptTokenCount,
    // Includes what the model thought, because that is paid for too.
    outputTokens:
      usageMetadata.totalTokenCount - usageMetadata.promptTokenCount,
  };
}

export const createGeminiProvider = (
  apiKey: string,
  model: string,
  baseUrl = BASE_URL,
): AiProvider => ({
  name: "gemini",

  async generate({ instructions, input, schema }) {
    try {
      const { data } = await axios.post<unknown>(
        `${baseUrl}/${model}:generateContent`,
        {
          systemInstruction: { parts: [{ text: instructions }] },
          contents: [{ role: "user", parts: [{ text: input }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseJsonSchema: schema,
            maxOutputTokens: MAX_OUTPUT_TOKENS,
          },
        },
        // In a header, so that the key never appears in an address.
        { headers: { "x-goog-api-key": apiKey }, timeout: TIMEOUT_MS },
      );
      return toAnswer(data, model);
    } catch (error) {
      throw axios.isAxiosError(error) ? toAiError(error) : error;
    }
  },
});
