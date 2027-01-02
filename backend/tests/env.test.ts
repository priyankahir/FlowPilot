import { describe, expect, it } from "vitest";
import { parseEnv } from "../src/config/env.js";

const valid = {
  NODE_ENV: "production",
  MONGODB_URI: "mongodb+srv://user:s3cret@cluster.example/flowpilot",
  FRONTEND_ORIGIN: "https://flowpilot.example/",
  JWT_ACCESS_SECRET: "x".repeat(32),
  PAYMENT_KEY_SECRET: "y".repeat(32),
  PAYMENT_WEBHOOK_SECRET: "z".repeat(32),
};

describe("parseEnv", () => {
  it("applies defaults and does not trust proxies unless told to", () => {
    expect(parseEnv(valid)).toMatchObject({ PORT: 4000, TRUST_PROXY_HOPS: 0 });
  });

  it("reduces the frontend address to its origin", () => {
    expect(parseEnv(valid).FRONTEND_ORIGIN).toBe("https://flowpilot.example");
  });

  it("refuses a signing secret that is easy to guess", () => {
    expect(() => parseEnv({ ...valid, JWT_ACCESS_SECRET: "secret" })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
  });

  it("takes only test keys of Razorpay, and both or none", () => {
    const keys = {
      RAZORPAY_KEY_ID: "rzp_test_abc",
      RAZORPAY_KEY_SECRET: "secret-of-the-key",
    };
    expect(parseEnv({ ...valid, ...keys })).toMatchObject(keys);
    expect(parseEnv({ ...valid, RAZORPAY_KEY_ID: "" })).not.toMatchObject({
      RAZORPAY_KEY_ID: "",
    });
    expect(() =>
      parseEnv({ ...valid, ...keys, RAZORPAY_KEY_ID: "rzp_live_abc" }),
    ).toThrow(/RAZORPAY_KEY_ID: must be a test key/);
    expect(() =>
      parseEnv({ ...valid, ...keys, RAZORPAY_KEY_SECRET: "" }),
    ).toThrow(/RAZORPAY_KEY_SECRET: must be set together/);
  });

  it("takes the key for emails only together with a sender", () => {
    const email = { BREVO_API_KEY: "key", EMAIL_FROM: "hello@example.com" };
    expect(parseEnv({ ...valid, ...email })).toMatchObject(email);
    expect(() => parseEnv({ ...valid, ...email, EMAIL_FROM: "" })).toThrow(
      /EMAIL_FROM: must be set together/,
    );
  });

  it("names every invalid variable", () => {
    expect(() => parseEnv({ NODE_ENV: "staging", PORT: "abc" })).toThrow(
      /NODE_ENV[\s\S]*PORT[\s\S]*MONGODB_URI/,
    );
  });

  it("never echoes the rejected value", () => {
    const attempt = () =>
      parseEnv({ ...valid, MONGODB_URI: "postgres://user:s3cret@host" });
    expect(attempt).toThrow(/MONGODB_URI/);
    expect(attempt).not.toThrow(/s3cret/);
  });
});
