import axios, { isAxiosError } from "axios";
import { getApiErrorCode } from "./apiError";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Set on a request that is repeated after a refresh, so it is repeated only once. */
    isRepeat?: boolean;
  }
}

const REFRESH_PATH = "/auth/refresh";
/** Time for the cookies of another tab's refresh to arrive. */
const CONFLICT_DELAY_MS = 500;

/**
 * The only Axios instance in the app. Requests are same-origin and forwarded to
 * the API by the rewrite in next.config.ts, which keeps cookies first-party.
 */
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

// Access tokens last 15 minutes. When one has expired, renew the session and
// repeat the request, so that callers only see an error if the session is over.
apiClient.interceptors.response.use(undefined, async (error: unknown) => {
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
