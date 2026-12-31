/** Routes are added here as their pages are built, so no link can point at a missing page. */
export const RoutePaths = {
  HOME: "/",
  PRICING: "/pricing",
  LOGIN: "/login",
  REGISTER: "/register",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
  DASHBOARD: "/dashboard",
  BILLING: "/dashboard/billing",
  SETTINGS: "/dashboard/settings",
  CHECKOUT: "/dashboard/billing/checkout",
} as const;

export const getCheckoutPath = (planId: string): string =>
  `${RoutePaths.CHECKOUT}?plan=${encodeURIComponent(planId)}`;
