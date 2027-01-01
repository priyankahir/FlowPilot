const MINUTE_MS = 60_000;
const MAX_JITTER_MS = 30_000;

/** About 1 minute, then 4. The random part keeps failed work from returning all at once. */
export const getRetryDelay = (attempts: number): number =>
  4 ** (attempts - 1) * MINUTE_MS + Math.random() * MAX_JITTER_MS;
