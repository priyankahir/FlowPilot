/** Takes minor units, such as paise, because that is how the API stores money. */
export const formatPrice = (minorUnits: number, currency: string): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: minorUnits % 100 === 0 ? 0 : 2,
  }).format(minorUnits / 100);

export const formatDate = (isoDate: string): string =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(
    new Date(isoDate),
  );

export const formatDateTime = (isoDate: string): string =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(isoDate));

/** Such as "1 Jan". The days of the statistics are in UTC. */
export const formatShortDay = (date: string): string =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(date));

const RELATIVE_STEPS = [
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
] as const;

/** Such as "3 hours ago". */
export const formatAgo = (isoDate: string): string => {
  const seconds = (Date.now() - new Date(isoDate).getTime()) / 1000;
  const step = RELATIVE_STEPS.find(([, length]) => seconds >= length);
  if (!step) return "Just now";
  const [unit, length] = step;
  return new Intl.RelativeTimeFormat("en").format(
    -Math.floor(seconds / length),
    unit,
  );
};

/** A date that has passed is work that starts at the next opportunity. */
export const formatUpcoming = (isoDate: string): string =>
  new Date(isoDate).getTime() <= Date.now()
    ? "In a moment"
    : formatDateTime(isoDate);

export const formatMilliseconds = (milliseconds: number): string =>
  milliseconds < 1000
    ? `${Math.round(milliseconds)} ms`
    : `${(milliseconds / 1000).toFixed(1)} s`;

/** Without decimals below 1 MB, where nobody needs them. */
export const formatBytes = (bytes: number): string =>
  bytes < 1_000_000
    ? `${Math.max(1, Math.round(bytes / 1000))} KB`
    : `${(bytes / 1_000_000).toFixed(1)} MB`;

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

/** Reads well after "every": "hour", "24 hours", "7 days". */
export const formatInterval = (minutes: number): string => {
  if (minutes < MINUTES_PER_HOUR) return `${minutes} minutes`;
  if (minutes === MINUTES_PER_HOUR) return "hour";
  return minutes > MINUTES_PER_DAY && minutes % MINUTES_PER_DAY === 0
    ? `${minutes / MINUTES_PER_DAY} days`
    : `${minutes / MINUTES_PER_HOUR} hours`;
};
