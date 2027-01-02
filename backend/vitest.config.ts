import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    globalSetup: ["tests/helpers/globalSetup.ts"],
    // Allows for bcrypt and a remote test database.
    testTimeout: 30_000,
    hookTimeout: 30_000,
    env: {
      NODE_ENV: "test",
      LOG_LEVEL: "silent",
      MONGODB_URI: "mongodb://127.0.0.1:27017/unused-in-tests",
      FRONTEND_ORIGIN: "http://localhost:3000",
      JWT_ACCESS_SECRET: "test-secret-that-is-long-enough-to-pass",
      PAYMENT_KEY_SECRET: "test-key-secret-that-is-long-enough-to-pass",
      PAYMENT_WEBHOOK_SECRET: "test-webhook-secret-that-is-long-enough",
      // Tests never ask a real AI, payment or email service.
      BREVO_API_KEY: "",
      EMAIL_FROM: "",
      GEMINI_API_KEY: "",
      RAZORPAY_KEY_ID: "",
      RAZORPAY_KEY_SECRET: "",
      // High enough that only the dedicated tests reach a limit.
      AUTH_RATE_LIMIT_PER_15_MINUTES: "10000",
      RATE_LIMIT_PER_MINUTE: "10000",
    },
  },
});
