/** NFR-10: at most 30 requests per minute per IP on `POST /api/route/assess` (ADR-0020). */
export const RATE_LIMIT_MAX_REQUESTS = 30;
export const RATE_LIMIT_WINDOW_MS = 60_000;

const NO_ADDRESS_KEY = "no-address";

interface Window {
  startedAtMs: number;
  count: number;
}

const windows = new Map<string, Window>();
let lastSweepMs = 0;

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first ? first : NO_ADDRESS_KEY;
}

/**
 * Fixed-window counter in the memory of the process. Counts the request; `limited` is
 * `true` when it is above the limit. Every request counts, valid or not.
 */
export function checkRateLimit(
  request: Request,
  limit: number = RATE_LIMIT_MAX_REQUESTS,
  windowMs: number = RATE_LIMIT_WINDOW_MS,
  nowMs: number = Date.now(),
): { limited: boolean } {
  if (nowMs - lastSweepMs >= windowMs) {
    for (const [key, window] of windows) {
      if (nowMs - window.startedAtMs >= windowMs) {
        windows.delete(key);
      }
    }
    lastSweepMs = nowMs;
  }

  const key = clientKey(request);
  const current = windows.get(key);
  if (!current || nowMs - current.startedAtMs >= windowMs) {
    windows.set(key, { startedAtMs: nowMs, count: 1 });
    return { limited: false };
  }

  current.count += 1;
  return { limited: current.count > limit };
}

/** For tests: forgets every counter. */
export function resetRateLimitsForTests(): void {
  windows.clear();
  lastSweepMs = 0;
}
