import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { Blob as NodeBlob } from "node:buffer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";

type Reply = { status: number; code?: string };

const originalAdapter = apiClient.defaults.adapter;
let calls: string[];

const answerWith = (reply: (path: string, attempt: number) => Reply) => {
  apiClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const path = config.url ?? "";
    calls.push(path);
    const attempt = calls.filter((call) => call === path).length;
    const { status, code } = reply(path, attempt);
    const body = { success: status < 400, message: "", code };
    const response = {
      status,
      data:
        config.responseType === "blob"
          ? new Blob([JSON.stringify(body)])
          : body,
      statusText: "",
      headers: {},
      config,
    };
    if (status < 400) return response;
    throw new AxiosError("failed", undefined, config, null, response);
  };
};

const expired: Reply = { status: 401, code: "UNAUTHENTICATED" };
const ok: Reply = { status: 200 };

beforeEach(() => {
  calls = [];
});

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
  vi.useRealTimers();
});

it("renews an expired session once for simultaneous requests and repeats them", async () => {
  answerWith((path, attempt) =>
    path === "/auth/refresh" || attempt > 1 ? ok : expired,
  );

  const responses = await Promise.all([
    apiClient.get("/users/me"),
    apiClient.get("/websites"),
  ]);

  expect(responses.map(({ status }) => status)).toEqual([200, 200]);
  expect(calls.filter((path) => path === "/auth/refresh")).toHaveLength(1);
  expect(calls).toHaveLength(5);
});

it("renews an expired session for a file, whose errors arrive as a file", async () => {
  // The Blob of jsdom is unknown to the Response of Node.
  vi.stubGlobal("Blob", NodeBlob);
  answerWith((path, attempt) =>
    path === "/auth/refresh" || attempt > 1 ? ok : expired,
  );

  const response = await apiClient.get("/receipt", { responseType: "blob" });
  vi.unstubAllGlobals();

  expect(response.status).toBe(200);
  expect(calls).toEqual(["/receipt", "/auth/refresh", "/receipt"]);
});

it("gives up when the session is over", async () => {
  answerWith(() => expired);

  await expect(apiClient.get("/users/me")).rejects.toMatchObject({
    response: { status: 401 },
  });
  expect(calls).toEqual(["/users/me", "/auth/refresh"]);
});

it("does not repeat a request forever", async () => {
  answerWith((path) => (path === "/auth/refresh" ? ok : expired));

  await expect(apiClient.get("/users/me")).rejects.toThrow();
  expect(calls).toEqual(["/users/me", "/auth/refresh", "/users/me"]);
});

it("uses the cookies of another tab that refreshed first", async () => {
  vi.useFakeTimers();
  answerWith((path, attempt) => {
    if (path === "/auth/refresh")
      return { status: 409, code: "REFRESH_CONFLICT" };
    return attempt > 1 ? ok : expired;
  });

  const request = apiClient.get("/users/me");
  await vi.runAllTimersAsync();

  expect((await request).status).toBe(200);
});

it("does not treat a wrong password as an expired session", async () => {
  answerWith(() => ({ status: 401, code: "INVALID_CREDENTIALS" }));

  await expect(apiClient.post("/auth/login")).rejects.toThrow();
  expect(calls).toEqual(["/auth/login"]);
});
