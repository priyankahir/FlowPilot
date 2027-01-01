/** Routes are added here as their pages are built, so no link can point at a missing page. */
export const RoutePaths = {
  HOME: "/",
  PRICING: "/pricing",
  LOGIN: "/login",
  REGISTER: "/register",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
  DASHBOARD: "/dashboard",
  WEBSITES: "/dashboard/websites",
  NEW_WEBSITE: "/dashboard/websites/new",
  BILLING: "/dashboard/billing",
  SETTINGS: "/dashboard/settings",
  CHECKOUT: "/dashboard/billing/checkout",
  ADMIN: "/admin",
  ADMIN_USERS: "/admin/users",
  ADMIN_WEBSITES: "/admin/websites",
  ADMIN_AUDITS: "/admin/audits",
  ADMIN_PAYMENTS: "/admin/payments",
  ADMIN_ACTIVITY: "/admin/activity",
} as const;

export const getWebsitePath = (websiteId: string): string =>
  `${RoutePaths.WEBSITES}/${websiteId}`;

export const getAuditPath = (websiteId: string, auditId: string): string =>
  `${getWebsitePath(websiteId)}/audits/${auditId}`;

export const getCheckoutPath = (planId: string): string =>
  `${RoutePaths.CHECKOUT}?plan=${encodeURIComponent(planId)}`;

export const getAdminUserPath = (userId: string): string =>
  `${RoutePaths.ADMIN_USERS}/${userId}`;
