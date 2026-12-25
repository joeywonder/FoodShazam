import "server-only";
import { AppError } from "./errors";

/**
 * Fixed-window counter held in this server's memory.
 *
 * Phase 1 only: Vercel runs several instances and restarts them, so counts
 * aren't shared. Phase 3 moves this to Postgres and adds the per-user limit.
 */
const windows = new Map<string, { count: number; resetAt: number }>();
const MAX_KEYS = 10_000;

export function takeToken(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): boolean {
  if (windows.size > MAX_KEYS) {
    for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
  }
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= limit;
}

/** Vercel sets these headers itself, so callers can't forge them there. */
export function clientIp(headers: Headers): string {
  const forwarded =
    headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for");
  return forwarded?.split(",")[0].trim() || headers.get("x-real-ip") || "unknown";
}

const TEN_MINUTES = 10 * 60 * 1000;

/** Every one of these costs money, so all three are capped. */
const LIMITS = { scan: 10, places: 30, place: 60 };

export function enforceRateLimit(action: keyof typeof LIMITS, headers: Headers) {
  if (!takeToken(`${action}:${clientIp(headers)}`, LIMITS[action], TEN_MINUTES)) {
    throw new AppError(
      "rate_limited",
      "You've reached the limit for now. Try again in about 10 minutes.",
      429,
    );
  }
}
