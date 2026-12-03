import { describe, expect, it } from "vitest";
import { sampleRoute } from "@/domain/geometry/sampleRoute";
import type { FlightParams, PointWeather } from "@/domain/types";
import type { CachedResponse } from "./cachedRequests";
import { AviationWeatherProvider } from "./AviationWeatherProvider";
import type { WeatherProvider } from "./WeatherProvider";
import { OpenMeteoProvider } from "./OpenMeteoProvider";

const epwr = { lat: 51.1027, lon: 16.8858 };
const epjg = { lat: 50.8989, lon: 15.7856 };

const flight: FlightParams = {
  departureTimeUtc: "2026-12-02T07:30:00.000Z",
  cruiseSpeedKt: 100,
  cruiseAltitudeFtAgl: 1000,
};

function modelPoint(visibilityM: number): PointWeather {
  return {
    visibilityM,
    ceilingFtAgl: "NONE",
    ceilingEstimated: true,
    windSpeedKt: 10,
    windDirectionDeg: 200,
    windGustKt: 14,
    tempAtCruiseC: 8,
    freezingLevelFtAmsl: 9000,
    capeJkg: 0,
    weatherCode: 0,
    isDay: true,
    source: "MODEL",
    validTimeUtc: "2026-12-02T08:00:00.000Z",
  };
}

class StubModelProvider implements WeatherProvider {
  constructor(private readonly points: PointWeather[]) {}

  async getRouteWeather() {
    return {
      points: this.points,
      dataSources: [
        {
          name: "Open-Meteo",
          fetchedAtUtc: "2026-12-02T07:00:00.000Z",
          kind: "MODEL" as const,
          status: "OK" as const,
        },
      ],
    };
  }
}

describe("FR-04, NFR-03 AviationWeather merge", () => {
  it("FR-04, NFR-03: METAR/TAF failure keeps model-only points and marks sources unavailable", async () => {
    const points = sampleRoute(epwr, epjg, flight);
    const inner = new StubModelProvider(
      points.map((_, i) => modelPoint(8000 - i * 100)),
    );
    const failFetcher = async (): Promise<CachedResponse> => {
      throw new Error("unavailable");
    };
    const provider = new AviationWeatherProvider(inner, {
      fetchMetar: failFetcher,
      fetchTaf: failFetcher,
      now: () => new Date("2026-12-02T07:00:00.000Z"),
    });
    const result = await provider.getRouteWeather(points, flight);
    expect(result.points[0].source).toBe("MODEL");
    expect(result.points.every((p) => p.visibilityM !== null)).toBe(true);
    const avn = result.dataSources.filter((s) => s.name === "AviationWeather");
    expect(avn.some((s) => s.status === "UNAVAILABLE")).toBe(true);
  });

  it("FR-04: no station near B skips METAR/TAF fetch and keeps MODEL at B", async () => {
    const points = sampleRoute(epwr, epjg, flight);
    const tafCalls: string[] = [];
    const metarCalls: string[] = [];
    const openMeteo = new OpenMeteoProvider(async () => {
      const locations = points.map((p) => ({
        latitude: p.lat,
        longitude: p.lon,
        elevation: 200,
        hourly: {
          time: ["2026-12-02T08:00"],
          visibility: [9000],
          cloud_cover_low: [0],
          wind_speed_180m: [10],
          wind_direction_180m: [200],
          wind_gusts_10m: [12],
          temperature_2m: [8],
          dew_point_2m: [6],
          freezing_level_height: [3000],
          cape: [0],
          weather_code: [0],
          is_day: [1],
        },
      }));
      return { data: locations, fetchedAtUtc: "2026-12-02T07:00:00.000Z" };
    });
    const provider = new AviationWeatherProvider(openMeteo, {
      fetchMetar: async (url) => {
        metarCalls.push(url);
        return {
          data: [],
          fetchedAtUtc: "2026-12-02T07:00:00.000Z",
        };
      },
      fetchTaf: async (url) => {
        tafCalls.push(url);
        return {
          data: [],
          fetchedAtUtc: "2026-12-02T07:00:00.000Z",
        };
      },
      now: () => new Date("2026-12-02T07:00:00.000Z"),
    });

    const result = await provider.getRouteWeather(points, flight);
    expect(result.points[points.length - 1].source).toBe("MODEL");
    expect(
      result.dataSources.some(
        (s) => s.point === "B" && s.status === "NO_STATION",
      ),
    ).toBe(true);
    expect(tafCalls.every((u) => !u.includes("EPJG"))).toBe(true);
  });

  it("FR-04: merged TAF at A lists Open-Meteo and TAF sources with fetch timestamps", async () => {
    const points = [
      {
        ...epwr,
        index: 0,
        distanceFromStartKm: 0,
        etaUtc: "2026-12-02T08:20:00.000Z",
      },
    ];
    const inner = new StubModelProvider([modelPoint(7000)]);
    const provider = new AviationWeatherProvider(inner, {
      fetchMetar: async () => ({
        data: [],
        fetchedAtUtc: "2026-12-02T07:05:00.000Z",
      }),
      fetchTaf: async () => ({
        data: [
          {
            icaoId: "EPWR",
            rawTAF: "TAF MERGED",
            issueTime: "2026-12-02T06:00:00.000Z",
            fcsts: [
              {
                timeFrom: Date.parse("2026-12-02T07:00:00.000Z") / 1000,
                timeTo: Date.parse("2026-12-02T11:00:00.000Z") / 1000,
                visib: 2.5,
                clouds: [{ cover: "BKN", base: 1800 }],
                fcstChange: "BASE",
              },
            ],
          },
        ],
        fetchedAtUtc: "2026-12-02T07:06:00.000Z",
      }),
      now: () => new Date("2026-12-02T07:00:00.000Z"),
    });
    const result = await provider.getRouteWeather(points, flight);
    expect(result.points[0].source).toBe("MERGED");
    expect(result.dataSources.some((s) => s.name === "Open-Meteo")).toBe(true);
    expect(
      result.dataSources.some((s) => s.kind === "TAF" && s.status === "OK"),
    ).toBe(true);
    expect(result.dataSources.find((s) => s.kind === "TAF")?.fetchedAtUtc).toBe(
      "2026-12-02T07:06:00.000Z",
    );
  });
});
