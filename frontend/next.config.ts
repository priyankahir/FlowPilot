import type { NextConfig } from "next";
import { parseServerEnv } from "./src/config/env";

const { API_ORIGIN } = parseServerEnv(process.env);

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
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
