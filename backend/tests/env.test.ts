import { describe, expect, it } from "vitest";
import { parseEnv } from "../src/config/env.js";

const valid = {
  NODE_ENV: "production",
  MONGODB_URI: "mongodb+srv://user:s3cret@cluster.example/flowpilot",
};

describe("parseEnv", () => {
  it("applies defaults and does not trust proxies unless told to", () => {
    expect(parseEnv(valid)).toMatchObject({ PORT: 4000, TRUST_PROXY_HOPS: 0 });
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
