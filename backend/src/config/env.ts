import { z } from "zod";

const secret = z.string().min(32, "must be at least 32 characters");

/** An empty line in .env means the same as no line. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (value === "" ? undefined : value),
    schema.optional(),
  );

const envSchema = z
  .object({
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
    // FlowPilot promises its visitors that no money moves, so a live key is refused.
    RAZORPAY_KEY_ID: optional(
      z
        .string()
        .regex(
          /^rzp_test_\w+$/,
          "must be a test key, which starts with rzp_test_",
        ),
    ),
    RAZORPAY_KEY_SECRET: optional(z.string().min(1)),
    RAZORPAY_WEBHOOK_SECRET: optional(
      z.string().min(16, "must be at least 16 characters"),
    ),
    BREVO_API_KEY: optional(z.string().trim().min(1)),
    EMAIL_FROM: optional(z.email("must be an email address")),
    GEMINI_API_KEY: z.string().trim().optional(),
    GEMINI_MODEL: z
      .string()
      .regex(/^[\w.-]+$/, "must be the name of a model")
      .default("gemini-3.5-flash-lite"),
    GEMINI_BASE_URL: z
      .url({ protocol: /^https?$/ })
      .default("https://generativelanguage.googleapis.com/v1beta/models"),
  })
  .refine((env) => !env.RAZORPAY_KEY_ID === !env.RAZORPAY_KEY_SECRET, {
    path: ["RAZORPAY_KEY_SECRET"],
    message: "must be set together with RAZORPAY_KEY_ID",
  })
  .refine((env) => !env.BREVO_API_KEY === !env.EMAIL_FROM, {
    path: ["EMAIL_FROM"],
    message: "must be set together with BREVO_API_KEY",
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
