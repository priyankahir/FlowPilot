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
