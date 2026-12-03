import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/route/assess/route";
import { resetRateLimitsForTests } from "@/app/api/_lib/rateLimit";
import { WeatherProviderUnavailableError } from "@/infrastructure/weather/WeatherProvider";
import * as getWeatherProviderModule from "@/infrastructure/weather/getWeatherProvider";
import { NextRequest } from "next/server";

const baseBody = {
  from: { lat: 50, lon: 19, label: "A" },
  to: { lat: 50.8543, lon: 19, label: "B" },
  flight: {
    departureTimeUtc: "2026-12-02T08:30:00.000Z",
    cruiseSpeedKt: 100,
    cruiseAltitudeFtAgl: 1000,
  },
  profileId: "standard-vfr",
};

function assessRequest(
  body: unknown,
  init?: { scenario?: string; ip?: string; now?: number },
) {
  const url = new URL("http://localhost/api/route/assess");
  if (init?.scenario) {
    url.searchParams.set("scenario", init.scenario);
  }
  const headers = new Headers({ "content-type": "application/json" });
  if (init?.ip) {
    headers.set("x-forwarded-for", init.ip);
  }
  return POST(
    new NextRequest(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
}

describe("FR-04 POST /api/route/assess", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T07:00:00.000Z"));
    process.env.WEATHER_PROVIDER = "mock";
    resetRateLimitsForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
    delete process.env.WEATHER_PROVIDER;
  });

  it("FR-04: mock assess returns RouteAssessment with 11 points", async () => {
    const response = await assessRequest({
      ...baseBody,
      flight: {
        ...baseBody.flight,
        departureTimeUtc: "2026-12-02T07:30:00.000Z",
      },
    });
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.distanceKm).toBeCloseTo(95, 0);
    expect(data.distanceNm).toBeCloseTo(51.3, 0);
    expect(data.trueCourseDeg).toBeCloseTo(0, 0);
    expect(data.flightTimeMin).toBeCloseTo(30.8, 0);
    expect(data.points).toHaveLength(11);
    expect(data.segments).toHaveLength(10);
    expect(data.points[0].point.etaUtc).toBe("2026-12-02T07:30:00.000Z");
    expect(data.generatedAtUtc).toMatch(/Z$/);
    expect(data.dataSources[0].fetchedAtUtc).toMatch(/Z$/);
  });

  it("FR-04: scenario clear vs storm-front changes weather", async () => {
    const clearRes = await assessRequest(baseBody, { scenario: "clear" });
    const stormRes = await assessRequest(baseBody, { scenario: "storm-front" });
    expect(clearRes.status).toBe(200);
    expect(stormRes.status).toBe(200);
    const clear = await clearRes.json();
    const storm = await stormRes.json();
    expect(clear.points[0].weather).not.toEqual(storm.points[0].weather);
  });

  it("FR-01: route shorter than 1 km returns ROUTE_TOO_SHORT", async () => {
    const response = await assessRequest({
      ...baseBody,
      to: { lat: 50.0036, lon: 19, label: "B" },
    });
    expect(response.status).toBe(422);
    expect((await response.json()).error.code).toBe("ROUTE_TOO_SHORT");
  });

  it("NFR-10: 31st request in a minute is rate limited", async () => {
    const ip = "203.0.113.7";
    for (let i = 0; i < 30; i++) {
      const res = await assessRequest(baseBody, { ip });
      expect(res.status).not.toBe(429);
    }
    const blocked = await assessRequest(baseBody, { ip });
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error.code).toBe("RATE_LIMITED");
  });

  it("FR-02: invalid fields return VALIDATION_ERROR without calling weather", async () => {
    const spy = vi.spyOn(getWeatherProviderModule, "getWeatherProvider");
    const cases = [
      { from: undefined },
      { from: { lat: 91, lon: 19, label: "A" } },
      { flight: { ...baseBody.flight, cruiseSpeedKt: 39 } },
      { flight: { ...baseBody.flight, cruiseSpeedKt: 161 } },
      { flight: { ...baseBody.flight, departureTimeUtc: "jutro" } },
      { profileId: undefined },
    ];
    for (const patch of cases) {
      const response = await assessRequest({ ...baseBody, ...patch });
      expect(response.status).toBe(400);
      expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    }
    expect(spy).not.toHaveBeenCalled();
    const ok40 = await assessRequest({
      ...baseBody,
      flight: { ...baseBody.flight, cruiseSpeedKt: 40 },
    });
    const ok160 = await assessRequest({
      ...baseBody,
      flight: { ...baseBody.flight, cruiseSpeedKt: 160 },
    });
    expect(ok40.status).toBe(200);
    expect(ok160.status).toBe(200);
    spy.mockRestore();
  });

  it("FR-02: departure outside window returns VALIDATION_ERROR", async () => {
    const tooEarly = await assessRequest({
      ...baseBody,
      flight: {
        ...baseBody.flight,
        departureTimeUtc: "2026-12-02T06:00:00.000Z",
      },
    });
    const tooLate = await assessRequest({
      ...baseBody,
      flight: {
        ...baseBody.flight,
        departureTimeUtc: "2026-12-04T07:01:00.000Z",
      },
    });
    expect(tooEarly.status).toBe(400);
    expect(tooLate.status).toBe(400);
    const onWindow = await assessRequest({
      ...baseBody,
      flight: {
        ...baseBody.flight,
        departureTimeUtc: "2026-12-04T07:00:00.000Z",
      },
    });
    expect(onWindow.status).toBe(200);
  });

  it("FR-01: 1 km and 300 km boundary routes return 200", async () => {
    const oneKm = await assessRequest({
      ...baseBody,
      to: { lat: 50.009, lon: 19, label: "B" },
    });
    expect(oneKm.status).toBe(200);
    const maxKm = await assessRequest({
      ...baseBody,
      to: { lat: 52.6979, lon: 19, label: "B" },
    });
    expect(maxKm.status).toBe(200);
  });

  it("FR-01: route longer than 300 km returns ROUTE_TOO_LONG", async () => {
    const response = await assessRequest({
      ...baseBody,
      to: { lat: 52.698, lon: 19, label: "B" },
    });
    expect(response.status).toBe(422);
    expect((await response.json()).error.code).toBe("ROUTE_TOO_LONG");
  });

  it("FR-04: unavailable weather provider returns WEATHER_PROVIDER_UNAVAILABLE", async () => {
    vi.spyOn(getWeatherProviderModule, "getWeatherProvider").mockReturnValue({
      getRouteWeather: async () => {
        throw new WeatherProviderUnavailableError();
      },
    });
    const response = await assessRequest(baseBody);
    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe(
      "WEATHER_PROVIDER_UNAVAILABLE",
    );
    vi.restoreAllMocks();
  });

  it("FR-02: invalid JSON returns VALIDATION_ERROR", async () => {
    const url = new URL("http://localhost/api/route/assess");
    const response = await POST(
      new NextRequest(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.error.code).toBe("VALIDATION_ERROR");
  });
});
