import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

const API_ORIGIN = "http://localhost:4000";

describe("parseServerEnv", () => {
  it("normalises the values to bare origins", () => {
    expect(
      parseServerEnv({
        API_ORIGIN: "http://localhost:4000/",
        SITE_URL: "https://flowpilot.example/home",
      }),
    ).toEqual({ API_ORIGIN, SITE_URL: "https://flowpilot.example" });
  });

  it.each([undefined, " ", "localhost:4000", "ftp://host"])(
    "rejects %j as the API",
    (value) => {
      expect(() => parseServerEnv({ API_ORIGIN: value })).toThrow(/API_ORIGIN/);
    },
  );

  it.each([undefined, " "])("uses the local address for %j", (value) => {
    expect(parseServerEnv({ API_ORIGIN, SITE_URL: value }).SITE_URL).toBe(
      "http://localhost:3000",
    );
  });

  it("rejects an address of the website without http", () => {
    expect(() =>
      parseServerEnv({ API_ORIGIN, SITE_URL: "flowpilot.example" }),
    ).toThrow(/SITE_URL/);
  });
});
