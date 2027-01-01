export type AiRequest = {
  /** How to do the work. Trusted text only. */
  instructions: string;
  /** What to work on. May contain text from websites that nobody has checked. */
  input: string;
  /** JSON Schema of the answer. */
  schema: Record<string, unknown>;
};

export type AiAnswer = {
  /** Not validated yet. Undefined if it was not JSON. */
  output: unknown;
  model: string;
  inputTokens: number;
  outputTokens: number;
};

/** The only view the application has of an AI service. */
export type AiProvider = {
  name: string;
  generate(request: AiRequest): Promise<AiAnswer>;
};

/** Why there is no answer. The message is for the log, not for users. */
export class AiError extends Error {
  constructor(
    message: string,
    readonly isTemporary: boolean,
    /** How long the service asks to wait. */
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "AiError";
  }
}
