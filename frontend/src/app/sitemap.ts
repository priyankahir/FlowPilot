import { parseServerEnv } from "@/config/env";
import { RoutePaths } from "@/constants/routePaths";
import type { MetadataRoute } from "next";

/** The pages that a visitor can find through a search. */
const PUBLIC_PATHS = [
  RoutePaths.HOME,
  RoutePaths.PRICING,
  RoutePaths.REGISTER,
  RoutePaths.LOGIN,
];

const sitemap = (): MetadataRoute.Sitemap => {
  const { SITE_URL } = parseServerEnv(process.env);
  return PUBLIC_PATHS.map((path) => ({ url: new URL(path, SITE_URL).href }));
};

export default sitemap;
