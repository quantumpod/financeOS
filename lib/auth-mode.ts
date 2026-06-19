export function isLocalAuthMode() {
  const requested = process.env.NEXT_PUBLIC_AUTH_MODE === "local" || process.env.AUTH_MODE === "local";
  return requested && process.env.VERCEL_ENV !== "production";
}
