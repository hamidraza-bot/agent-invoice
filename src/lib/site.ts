/** Canonical public origin. Set NEXT_PUBLIC_APP_URL in production to override. */
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "https://agent-invoice-xi.vercel.app").replace(/\/$/, "");
