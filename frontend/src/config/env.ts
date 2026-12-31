export type ServerEnv = { API_ORIGIN: string };

/** Fails the build or dev server early instead of proxying to "undefined". */
export function parseServerEnv(
  source: Record<string, string | undefined>,
): ServerEnv {
  const raw = source.API_ORIGIN?.trim();
  if (!raw) {
    throw new Error("API_ORIGIN is required (see .env.example)");
  }
  if (!URL.canParse(raw) || !/^https?:$/.test(new URL(raw).protocol)) {
    throw new Error("API_ORIGIN must be an http(s) URL");
  }
  return { API_ORIGIN: new URL(raw).origin };
}
