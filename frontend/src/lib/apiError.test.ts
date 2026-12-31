import { AxiosError, type AxiosResponse } from "axios";
import { describe, expect, it, vi } from "vitest";
import { applyFieldErrors, getApiErrorMessage } from "./apiError";

const errorWithBody = (data: unknown, status = 400) =>
  new AxiosError("failed", undefined, undefined, undefined, {
    data,
    status,
  } as AxiosResponse);

const validationError = errorWithBody({
  success: false,
  message: "Please check the highlighted fields",
  code: "VALIDATION_FAILED",
  error: { email: ["Already registered", "Second"], other: ["Unknown field"] },
});

describe("getApiErrorMessage", () => {
  it("uses the API message", () => {
    expect(getApiErrorMessage(validationError)).toBe(
      "Please check the highlighted fields",
    );
  });

  it("explains a missing response as a connection problem", () => {
    expect(getApiErrorMessage(new AxiosError("Network Error"))).toMatch(
      /couldn't reach the server/,
    );
  });

  it("reports a proxy failure as the service being unavailable", () => {
    expect(
      getApiErrorMessage(errorWithBody("Internal Server Error", 500)),
    ).toMatch(/temporarily unavailable/);
  });

  it("never surfaces unexpected bodies or internal errors", () => {
    expect(getApiErrorMessage(errorWithBody("<html>Bad gateway"))).toMatch(
      /Something went wrong/,
    );
    expect(getApiErrorMessage(new TypeError("x is undefined"))).toMatch(
      /Something went wrong/,
    );
  });
});

describe("applyFieldErrors", () => {
  it("sets the first message on known fields only", () => {
    const setError = vi.fn();
    expect(applyFieldErrors(validationError, setError, ["email"])).toBe(true);
    expect(setError.mock.calls).toEqual([
      ["email", { type: "server", message: "Already registered" }],
    ]);
  });

  it("reports when nothing matched so the caller can fall back to a toast", () => {
    expect(applyFieldErrors(validationError, vi.fn(), ["name"])).toBe(false);
  });
});
