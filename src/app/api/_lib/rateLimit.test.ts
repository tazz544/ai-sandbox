import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RATE_LIMIT_MAX_REQUESTS,
  checkRateLimit,
  resetRateLimitsForTests,
} from "@/app/api/_lib/rateLimit";

function requestWithIp(ip: string): Request {
  return new Request("http://localhost/api/route/assess", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
  });
}

describe("NFR-10 rate limit", () => {
  beforeEach(() => {
    resetRateLimitsForTests();
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("NFR-10: allows 30 requests per IP per minute", () => {
    const ip = "203.0.113.7";
    const now = 0;
    for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
      expect(
        checkRateLimit(requestWithIp(ip), undefined, undefined, now).limited,
      ).toBe(false);
    }
    expect(
      checkRateLimit(requestWithIp(ip), undefined, undefined, now).limited,
    ).toBe(true);
    expect(
      checkRateLimit(requestWithIp("203.0.113.8"), undefined, undefined, now)
        .limited,
    ).toBe(false);
    vi.advanceTimersByTime(61_000);
    const later = 61_000;
    expect(
      checkRateLimit(requestWithIp(ip), undefined, undefined, later).limited,
    ).toBe(false);
  });
});
