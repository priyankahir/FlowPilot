export type AiMessage = { role: "user" | "assistant"; text: string };

export type AiRequest = {
  instructions: string;
  /** What to work on. May contain text from websites that nobody has checked. */
  input: string;
  /** What was said about the input. It ends with the question to answer. */
  conversation?: AiMessage[];
  schema: Record<string, unknown>;
};

export type AiAnswer = {
  output: unknown;
  model: string;
  inputTokens: number;
  outputTokens: number;
};

export type AiProvider = {
  name: string;
  generate(request: AiRequest): Promise<AiAnswer>;
  /** Calls `onProgress` with all the text so far, each time there is more of it. */
  stream(
    request: AiRequest,
    onProgress: (textSoFar: string) => void,
  ): Promise<AiAnswer>;
};

export class AiError extends Error {
  constructor(
    message: string,
    readonly isTemporary: boolean,
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "AiError";
  }
}
