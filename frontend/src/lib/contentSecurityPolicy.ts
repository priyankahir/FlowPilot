export const NONCE_HEADER = "x-nonce";

/**
 * Only scripts that carry the code of this one answer run, and whatever they load.
 * Text from an audited website or an AI can never become a script, even if it
 * reached the page as HTML.
 *
 * Styles may be inline: the charts set their sizes as attributes, and the toasts
 * bring a style element that cannot carry a code.
 *
 * Razorpay shows its payment window in a frame. Its script reports there how it works.
 */
export const getContentSecurityPolicy = (
  nonce: string,
  isDevelopment = process.env.NODE_ENV === "development",
): string =>
  [
    "default-src 'self'",
    // React needs eval in development, to show where an error comes from.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "connect-src 'self' https://lumberjack.razorpay.com",
    "frame-src https://api.razorpay.com",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
