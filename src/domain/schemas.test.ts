import { describe, expect, it, vi } from "vitest";
import {
  CRUISE_SPEED_MAX_KT,
  CRUISE_SPEED_MIN_KT,
  ROUTE_MAX_KM,
  ROUTE_MIN_KM,
  distanceIssueCode,
  nearestStationQuerySchema,
  placesSearchQuerySchema,
  routeRequestSchema,
} from "@/domain/schemas";

const validRoute = {
  from: { lat: 50, lon: 19, label: "A" },
  to: { lat: 50.8543, lon: 19, label: "B" },
  flight: {
    departureTimeUtc: "2026-12-02T07:30:00.000Z",
    cruiseSpeedKt: 100,
    cruiseAltitudeFtAgl: 1000,
  },
  profileId: "standard-vfr",
};

describe("FR-02 routeRequestSchema", () => {
  it("FR-02: accepts boundary speed and departure window", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T07:00:00.000Z").getTime());
    expect(
      routeRequestSchema.safeParse({
        ...validRoute,
        flight: { ...validRoute.flight, cruiseSpeedKt: CRUISE_SPEED_MIN_KT },
      }).success,
    ).toBe(true);
    expect(
      routeRequestSchema.safeParse({
        ...validRoute,
        flight: { ...validRoute.flight, cruiseSpeedKt: CRUISE_SPEED_MAX_KT },
      }).success,
    ).toBe(true);
    expect(
      routeRequestSchema.safeParse({
        ...validRoute,
        flight: {
          ...validRoute.flight,
          departureTimeUtc: "2026-12-04T07:00:00.000Z",
        },
      }).success,
    ).toBe(true);
    vi.useRealTimers();
  });

  it("FR-01: rejects routes shorter than 1 km and longer than 300 km", () => {
    const short = routeRequestSchema.safeParse({
      ...validRoute,
      to: { lat: 50.0036, lon: 19, label: "B" },
    });
    expect(short.success).toBe(false);
    expect(
      short.error?.issues.some(
        (i) => distanceIssueCode(i) === "ROUTE_TOO_SHORT",
      ),
    ).toBe(true);
    const long = routeRequestSchema.safeParse({
      ...validRoute,
      to: { lat: 53.0, lon: 19, label: "B" },
    });
    expect(long.success).toBe(false);
    expect(
      long.error?.issues.some((i) => distanceIssueCode(i) === "ROUTE_TOO_LONG"),
    ).toBe(true);
    expect(ROUTE_MIN_KM).toBe(1);
    expect(ROUTE_MAX_KM).toBe(300);
  });
});

describe("FR-01 query schemas", () => {
  it("FR-01: places search requires two characters", () => {
    expect(placesSearchQuerySchema.safeParse({ q: "w" }).success).toBe(false);
    expect(placesSearchQuerySchema.safeParse({ q: "wr" }).success).toBe(true);
  });

  it("FR-04: nearest station validates coordinates", () => {
    expect(
      nearestStationQuerySchema.safeParse({ lat: 91, lon: 0 }).success,
    ).toBe(false);
    expect(
      nearestStationQuerySchema.safeParse({
        lat: "51.1",
        lon: "16.8",
      }).success,
    ).toBe(true);
  });
});
