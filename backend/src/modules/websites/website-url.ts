/** At least two labels, the last one not numeric, which also rules out IP addresses. */
const DOMAIN_NAME =
  /^(?:[a-z\d_](?:[a-z\d_-]{0,61}[a-z\d_])?\.)+(?:[a-z]{2,63}|xn--[a-z\d-]{1,59})$/;
const MAX_HOSTNAME_LENGTH = 253;

export type WebsiteAddress = {
  /** Where an audit starts. */
  url: string;
  hostname: string;
  /** Equal for addresses that lead to the same website. */
  key: string;
};

/**
 * Accepts what people type or paste, such as "example.com". This only checks the
 * form of the address. Where it leads can change at any time, so the network
 * check belongs to the moment the website is fetched.
 */
export function parseWebsiteUrl(input: string): WebsiteAddress | undefined {
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(input);
  const parsed = URL.parse(hasScheme ? input : `https://${input}`);
  if (
    !parsed ||
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    parsed.port
  ) {
    return undefined;
  }

  const hostname = parsed.hostname.replace(/\.$/, "");
  if (hostname.length > MAX_HOSTNAME_LENGTH || !DOMAIN_NAME.test(hostname)) {
    return undefined;
  }

  const path = parsed.pathname.replace(/\/+$/, "");
  return {
    url: `${parsed.protocol}//${hostname}${path}`,
    hostname,
    key: hostname.replace(/^www\./, "") + path,
  };
}
