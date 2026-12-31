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
