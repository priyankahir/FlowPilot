import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

describe("parseServerEnv", () => {
  it("normalises the value to a bare origin", () => {
    expect(parseServerEnv({ API_ORIGIN: "http://localhost:4000/" })).toEqual({
      API_ORIGIN: "http://localhost:4000",
    });
  });

  it.each([undefined, " ", "localhost:4000", "ftp://host"])(
    "rejects %j",
    (value) => {
      expect(() => parseServerEnv({ API_ORIGIN: value })).toThrow(/API_ORIGIN/);
    },
  );
});
