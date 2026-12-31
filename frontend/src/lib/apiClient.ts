import axios from "axios";

/**
 * The only Axios instance in the app. Requests are same-origin and forwarded to
 * the API by the rewrite in next.config.ts, which keeps cookies first-party.
 */
export const apiClient = axios.create({
  baseURL: "/api/v1",
  timeout: 30_000,
  headers: { Accept: "application/json" },
});
