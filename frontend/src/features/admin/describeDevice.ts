/** The first match counts: Edge and Opera also call themselves Chrome, and Chrome Safari. */
const BROWSERS = [
  ["Edge", /Edg/],
  ["Opera", /OPR/],
  ["Firefox", /Firefox|FxiOS/],
  ["Chrome", /Chrome|CriOS/],
  ["Safari", /Safari/],
] as const;
const SYSTEMS = [
  ["iPhone", /iPhone/],
  ["iPad", /iPad/],
  ["Android", /Android/],
  ["Windows", /Windows/],
  ["Mac", /Macintosh/],
  ["Linux", /Linux/],
] as const;

const findName = (
  list: readonly (readonly [string, RegExp])[],
  userAgent: string,
) => list.find(([, pattern]) => pattern.test(userAgent))?.[0];

/** Such as "Chrome on Windows". Only for orientation: a browser can claim anything. */
export const describeDevice = (userAgent: string | null): string => {
  const browser = userAgent && findName(BROWSERS, userAgent);
  const system = userAgent && findName(SYSTEMS, userAgent);
  if (browser && system) return `${browser} on ${system}`;
  return browser || system || "Unknown device";
};
