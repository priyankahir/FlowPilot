import { RoutePaths } from "@/constants/routePaths";
import type { CurrentUser } from "./auth.service";

type Role = CurrentUser["role"];
type RoleArea = { path: string; role: Role; otherwise: string; reason: string };

/** The pages for one role, and where the other one goes instead. All others are for both. */
const ROLE_AREAS: RoleArea[] = [
  {
    path: RoutePaths.ADMIN,
    role: "admin",
    otherwise: RoutePaths.DASHBOARD,
    reason: "Only admins can open that page.",
  },
  {
    path: RoutePaths.BILLING,
    role: "user",
    otherwise: RoutePaths.ADMIN_PLANS,
    reason: "Admins have every feature and need no plan.",
  },
];

const isInside = (path: string, area: string): boolean =>
  path.startsWith(area) && /^([/?]|$)/.test(path.slice(area.length));

/** The area that keeps this role from a page, if there is one. */
export const findClosedArea = (path: string, role: Role) =>
  ROLE_AREAS.find((area) => area.role !== role && isInside(path, area.path));

/** The page, or the one this role uses instead. */
export const getPathForRole = (path: string, role: Role): string =>
  findClosedArea(path, role)?.otherwise ?? path;
