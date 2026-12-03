import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sampleRoute } from "@/domain/geometry/sampleRoute";
import type { FlightParams } from "@/domain/types";
import { getWeatherProvider } from "./getWeatherProvider";
import { MockWeatherProvider } from "./MockWeatherProvider";
import { WeatherProviderUnavailableError } from "./WeatherProvider";

const openMeteoUrls: string[] = [];

vi.mock("@/infrastructure/weather/cachedRequests", () => ({
  fetchModelForecast: vi.fn(async (url: string) => {
    openMeteoUrls.push(url);
    throw new Error("open-meteo down");
  }),
  fetchMetar: vi.fn(async () => {
    throw new Error("metar down");
  }),
  fetchTaf: vi.fn(async () => {
    throw new Error("taf down");
  }),
}));

const epwr = { lat: 51.1027, lon: 16.8858 };
const epjg = { lat: 50.8989, lon: 15.7856 };

const flight: FlightParams = {
  departureTimeUtc: "2026-12-02T07:30:00.000Z",
  cruiseSpeedKt: 100,
  cruiseAltitudeFtAgl: 1000,
};

describe("FR-04, NFR-09, NFR-10 provider selection", () => {
  const env = process.env.WEATHER_PROVIDER;

  beforeEach(() => {
    openMeteoUrls.length = 0;
  });

  afterEach(() => {
    if (env === undefined) {
      delete process.env.WEATHER_PROVIDER;
    } else {
      process.env.WEATHER_PROVIDER = env;
    }
    vi.unstubAllGlobals();
  });

  it("FR-04, NFR-09, NFR-10: scenario mock, WEATHER_PROVIDER mock default, else Open-Meteo", async () => {
    process.env.WEATHER_PROVIDER = "live";
    expect(getWeatherProvider("fog-in-valley")).toBeInstanceOf(
      MockWeatherProvider,
    );

    process.env.WEATHER_PROVIDER = "mock";
    const mockDefault = getWeatherProvider();
    const points = sampleRoute(epwr, epjg, flight).slice(0, 3);
    const clear = await mockDefault.getRouteWeather(points, flight);
    expect(clear.points.every((p) => (p.visibilityM ?? 0) >= 5000)).toBe(true);

    delete process.env.WEATHER_PROVIDER;
    openMeteoUrls.length = 0;
    await expect(
      getWeatherProvider().getRouteWeather(points, flight),
    ).rejects.toBeInstanceOf(WeatherProviderUnavailableError);
    expect(openMeteoUrls.some((u) => u.includes("open-meteo.com"))).toBe(true);
  });

  it("FR-04, NFR-09: named scenario uses mock regardless of WEATHER_PROVIDER", async () => {
    process.env.WEATHER_PROVIDER = "live";
    const provider = getWeatherProvider("fog-in-valley");
    expect(provider).toBeInstanceOf(MockWeatherProvider);
    const points = sampleRoute(epwr, epjg, flight);
    const result = await provider.getRouteWeather(points, flight);
    expect(result.points.some((p) => (p.visibilityM ?? 10_000) < 1500)).toBe(
      true,
    );
  });

  it("FR-04, NFR-09: WEATHER_PROVIDER mock without scenario serves the clear default", async () => {
    process.env.WEATHER_PROVIDER = "mock";
    const provider = getWeatherProvider();
    const points = sampleRoute(epwr, epjg, flight);
    const result = await provider.getRouteWeather(points, flight);
    expect(result.points.every((p) => (p.visibilityM ?? 0) >= 5000)).toBe(true);
  });

  it("FR-04, NFR-10: live selection issues an Open-Meteo request", async () => {
    delete process.env.WEATHER_PROVIDER;
    const provider = getWeatherProvider();
    const points = sampleRoute(epwr, epjg, flight);
    await expect(
      provider.getRouteWeather(points, flight),
    ).rejects.toBeInstanceOf(WeatherProviderUnavailableError);
    expect(openMeteoUrls.some((u) => u.includes("open-meteo.com"))).toBe(true);
  });
});
