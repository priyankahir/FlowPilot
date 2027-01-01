import dns from "node:dns";
import type { LookupFunction } from "node:net";
import ipaddr from "ipaddr.js";
import { AuditError } from "./audit-error.js";

/**
 * Users choose the addresses that the server visits. Everything here keeps those
 * visits out of private networks (SSRF). See SECURITY.md.
 */

const blocked = () =>
  new AuditError("This address does not lead to a public website.", false);

/** IPv4 addresses inside IPv6 ones are unpacked first. "unicast" leaves out every special range. */
export const isPublicAddress = (address: string): boolean =>
  ipaddr.isValid(address) && ipaddr.process(address).range() === "unicast";

/** Called for the first address and for the destination of every redirect. */
export function assertAllowedUrl(url: URL): void {
  const isPlainWebAddress =
    ["http:", "https:"].includes(url.protocol) &&
    !url.port &&
    !url.username &&
    !url.password;
  // No DNS lookup happens for an IP address, so the check below would not see it.
  const isIpAddress = ipaddr.isValid(url.hostname.replace(/^\[|\]$/g, ""));
  if (!isPlainWebAddress || isIpAddress) throw blocked();
}

/**
 * Takes the place of the DNS lookup of a connection. The connection then uses the
 * addresses that were checked here, so DNS cannot give a different answer in between.
 */
export const lookupPublicAddress: LookupFunction = (
  hostname,
  options,
  callback,
) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, []);
    const [first] = addresses;
    if (!first || !addresses.every(({ address }) => isPublicAddress(address))) {
      return callback(blocked(), []);
    }
    if (options.all) return callback(null, addresses);
    callback(null, first.address, first.family);
  });
};
