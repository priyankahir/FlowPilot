import { z } from "zod";

const secret = z.string().min(32, "must be at least 32 characters");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  MONGODB_URI: z
    .string()
    .regex(
      /^mongodb(\+srv)?:\/\/\S+$/,
      "must start with mongodb:// or mongodb+srv://",
    ),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(300),
  AUTH_RATE_LIMIT_PER_15_MINUTES: z.coerce
    .number()
    .int()
    .positive()
    .default(30),
  AUDIT_CONCURRENCY: z.coerce.number().int().min(1).max(50).default(3),
  FRONTEND_ORIGIN: z
    .url({ protocol: /^https?$/ })
    .transform((url) => new URL(url).origin),
  JWT_ACCESS_SECRET: secret,
  PAYMENT_KEY_SECRET: secret,
  PAYMENT_WEBHOOK_SECRET: secret,
  GEMINI_API_KEY: z.string().trim().optional(),
  GEMINI_MODEL: z
    .string()
    .regex(/^[\w.-]+$/, "must be the name of a model")
    .default("gemini-3.5-flash-lite"),
  GEMINI_BASE_URL: z
    .url({ protocol: /^https?$/ })
    .default("https://generativelanguage.googleapis.com/v1beta/models"),
});

type Env = z.infer<typeof envSchema>;

/** Reports variable names and reasons only, never values, so secrets stay out of logs. */
export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const problems = result.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(
    `Invalid environment configuration (see .env.example):\n${problems}`,
  );
}

export const env = parseEnv(process.env);
