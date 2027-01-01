export type ServerEnv = { API_ORIGIN: string; SITE_URL: string };

const DEFAULT_SITE_URL = "http://localhost:3000";

const parseOrigin = (name: string, value: string): string => {
  if (!URL.canParse(value) || !/^https?:$/.test(new URL(value).protocol)) {
    throw new Error(`${name} must be an http(s) URL`);
  }
  return new URL(value).origin;
};

/** Fails the build or dev server early instead of proxying to "undefined". */
export function parseServerEnv(
  source: Record<string, string | undefined>,
): ServerEnv {
  const apiOrigin = source.API_ORIGIN?.trim();
  if (!apiOrigin) {
    throw new Error("API_ORIGIN is required (see .env.example)");
  }
  return {
    API_ORIGIN: parseOrigin("API_ORIGIN", apiOrigin),
    SITE_URL: parseOrigin(
      "SITE_URL",
      source.SITE_URL?.trim() || DEFAULT_SITE_URL,
    ),
  };
}
