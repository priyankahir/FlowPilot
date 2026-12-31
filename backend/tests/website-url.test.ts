import { describe, expect, it } from "vitest";
import { parseWebsiteUrl } from "../src/modules/websites/website-url.js";

describe("parseWebsiteUrl", () => {
  it.each([
    ["example.com", "https://example.com"],
    ["  https://Example.COM/  ".trim(), "https://example.com"],
    ["http://example.com", "http://example.com"],
    ["https://example.com./", "https://example.com"],
    ["https://example.com:443/", "https://example.com"],
    ["user.github.io/Project/", "https://user.github.io/Project"],
    ["https://example.com/a?utm_source=x#top", "https://example.com/a"],
    ["https://bücher.example", "https://xn--bcher-kva.example"],
  ])("reads %s as %s", (input, url) => {
    expect(parseWebsiteUrl(input)?.url).toBe(url);
  });

  it("gives addresses of the same website the same key", () => {
    const keys = [
      "example.com",
      "http://example.com/",
      "https://www.example.com",
      "HTTPS://WWW.EXAMPLE.COM/#about",
    ].map((input) => parseWebsiteUrl(input)?.key);
    expect(new Set(keys)).toEqual(new Set(["example.com"]));
  });

  it.each([
    "",
    "not a website",
    "example",
    "localhost",
    "localhost:3000",
    "https://example.com:8080",
    "ftp://example.com",
    "javascript:alert(1)",
    "file:///etc/passwd",
    "mailto:someone@example.com",
    "https://user:secret@example.com",
    // Every way to write an IP address, including 127.0.0.1 as one number.
    "http://127.0.0.1",
    "http://2130706433",
    "http://0x7f.1",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]",
    "http://[::ffff:127.0.0.1]",
    `https://${"a".repeat(64)}.com`,
  ])("refuses %j", (input) => {
    expect(parseWebsiteUrl(input)).toBeUndefined();
  });
});
