import { env } from "../../config/env.js";
import type { AiProvider } from "./ai-provider.js";
import { createGeminiProvider } from "./gemini-provider.js";

export const aiProvider: AiProvider | undefined = env.GEMINI_API_KEY
  ? createGeminiProvider(
      env.GEMINI_API_KEY,
      env.GEMINI_MODEL,
      env.GEMINI_BASE_URL,
    )
  : undefined;
