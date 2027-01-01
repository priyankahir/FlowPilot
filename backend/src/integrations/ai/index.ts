import { env } from "../../config/env.js";
import type { AiProvider } from "./ai-provider.js";
import { createGeminiProvider } from "./gemini-provider.js";

/** Undefined without a key. Everything else works without AI. */
export const aiProvider: AiProvider | undefined = env.GEMINI_API_KEY
  ? createGeminiProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL)
  : undefined;
