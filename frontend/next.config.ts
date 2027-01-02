import type { NextConfig } from "next";
import { parseServerEnv } from "./src/config/env";

const { API_ORIGIN, SITE_URL } = parseServerEnv(process.env);

/** The Content Security Policy is different for every answer, so src/proxy.ts sets it. */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The payment window opens the page of the bank and has to stay connected to it.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  {
    key: "Permissions-Policy",
    value: "camera=(), geolocation=(), microphone=(), payment=()",
  },
  // Browsers remember it for a year, so only where the public address has HTTPS.
  ...(SITE_URL.startsWith("https:")
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The sidebar has its own button in the corner that Next.js uses by default.
  devIndicators: { position: "bottom-right" },
  // The main folder has its own lockfile, which Next.js would take for the project root.
  turbopack: { root: import.meta.dirname },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${API_ORIGIN}/api/v1/:path*`,
      },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
