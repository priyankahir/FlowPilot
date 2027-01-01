import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { fetchResource } from "../src/modules/audits/engine/fetch-resource.js";
import {
  assertAllowedUrl,
  isPublicAddress,
  lookupPublicAddress,
} from "../src/modules/audits/engine/network-guard.js";

const options = { maxBytes: 1_000, signal: new AbortController().signal };

it.each([
  ["this computer", "127.0.0.1"],
  ["this computer, IPv6", "::1"],
  ["a home network", "192.168.1.1"],
  ["a company network", "10.0.0.5"],
  ["a container network", "172.17.0.1"],
  ["cloud metadata", "169.254.169.254"],
  ["cloud metadata, IPv6", "fd00:ec2::254"],
  ["a provider network", "100.64.0.1"],
  ["every address", "0.0.0.0"],
  ["multicast", "224.0.0.1"],
  ["a reserved range", "240.0.0.1"],
  ["a private address inside IPv6", "::ffff:10.0.0.1"],
  ["a private address behind NAT64", "64:ff9b::a00:1"],
  ["a local IPv6 link", "fe80::1"],
])("does not accept %s", (_name, address) => {
  expect(isPublicAddress(address)).toBe(false);
});

it.each(["93.184.216.34", "2606:2800:220:1:248:1893:25c8:1946"])(
  "accepts the public address %s",
  (address) => {
    expect(isPublicAddress(address)).toBe(true);
  },
);

it.each([
  "ftp://example.com",
  "file:///etc/passwd",
  "http://example.com:8080",
  "http://user:secret@example.com",
  "http://169.254.169.254/latest/meta-data",
  "http://2130706433",
  "http://0x7f.1",
  "http://[::1]",
])("refuses to visit %s", (address) => {
  expect(() => assertAllowedUrl(new URL(address))).toThrow(/public website/);
});

describe("names that lead to a private address", () => {
  it("fail in the lookup that the connection uses", async () => {
    const error = await new Promise((resolve) => {
      lookupPublicAddress("localhost", { all: true }, resolve);
    });
    expect(error).toMatchObject({ isTemporary: false });
  });

  it("never receive a request", async () => {
    let wasReached = false;
    const server = createServer((_req, res) => {
      wasReached = true;
      res.end();
    });
    await new Promise<void>((resolve) => server.listen(0, resolve));
    try {
      const { port } = server.address() as AddressInfo;
      await expect(
        fetchResource(new URL(`http://localhost:${port}`), options),
      ).rejects.toThrow(/public website/);
      await expect(
        fetchResource(new URL("http://localhost"), options),
      ).rejects.toThrow(/public website/);
      expect(wasReached).toBe(false);
    } finally {
      server.close();
    }
  });
});
