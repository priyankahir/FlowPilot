import { parseServerEnv } from "@/config/env";
import { RoutePaths } from "@/constants/routePaths";
import type { MetadataRoute } from "next";

const robots = (): MetadataRoute.Robots => ({
  rules: {
    userAgent: "*",
    allow: RoutePaths.HOME,
    disallow: [RoutePaths.DASHBOARD, RoutePaths.ADMIN, "/api/"],
  },
  sitemap: `${parseServerEnv(process.env).SITE_URL}/sitemap.xml`,
});

export default robots;
