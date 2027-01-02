import axios, { isAxiosError } from "axios";
import { getApiErrorCode } from "./apiError";

declare module "axios" {
  interface AxiosRequestConfig {
    isRepeat?: boolean;
  }
}

const REFRESH_PATH = "/auth/refresh";
const CONFLICT_DELAY_MS = 500;

export const apiClient = axios.create({
  baseURL: "/api/v1",
  timeout: 30_000,
  headers: { Accept: "application/json" },
});

async function refreshSession(): Promise<void> {
  try {
    await apiClient.post(REFRESH_PATH);
  } catch (error) {
    if (getApiErrorCode(error) !== "REFRESH_CONFLICT") throw error;
    await new Promise((resolve) => setTimeout(resolve, CONFLICT_DELAY_MS));
  }
}

let pendingRefresh: Promise<void> | undefined;

/** Requests that expire together share one refresh, because each refresh token works once. */
const refreshOnce = () =>
  (pendingRefresh ??= refreshSession().finally(() => {
    pendingRefresh = undefined;
  }));

/** A request for a stream or a file gets its errors in that form, too. They are read as JSON here. */
async function readErrorBody(error: unknown): Promise<void> {
  const response = isAxiosError(error) ? error.response : undefined;
  const data: unknown = response?.data;
  if (!response) return;
  if (!(data instanceof ReadableStream || data instanceof Blob)) return;
  response.data = await new Response(data).json().catch(() => null);
}

// Access tokens last 15 minutes. When one has expired, renew the session and
// repeat the request, so that callers only see an error if the session is over.
apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  await readErrorBody(error);
  const request = isAxiosError(error) ? error.config : undefined;
  if (
    !request ||
    request.isRepeat ||
    request.url === REFRESH_PATH ||
    getApiErrorCode(error) !== "UNAUTHENTICATED"
  ) {
    throw error;
  }
  await refreshOnce();
  return apiClient.request({ ...request, isRepeat: true });
});
