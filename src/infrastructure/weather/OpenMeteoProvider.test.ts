import { describe, expect, it, vi } from "vitest";
import { sampleRoute } from "@/domain/geometry/sampleRoute";
import type { FlightParams, SamplePoint } from "@/domain/types";
import type { CachedResponse } from "./cachedRequests";
import { OpenMeteoProvider, buildForecastUrl } from "./OpenMeteoProvider";
import { WeatherProviderUnavailableError } from "./WeatherProvider";

const epwr = { lat: 51.1027, lon: 16.8858 };
const epjg = { lat: 50.8989, lon: 15.7856 };

const flight: FlightParams = {
  departureTimeUtc: "2026-12-02T07:30:00.000Z",
  cruiseSpeedKt: 100,
  cruiseAltitudeFtAgl: 1000,
};

function hourlySeries(
  times: string[],
  rows: Record<string, number | string>[],
): Record<string, unknown> {
  const hourly: Record<string, unknown> = { time: times };
  for (const key of Object.keys(rows[0])) {
    hourly[key] = rows.map((row) => row[key]);
  }
  return hourly;
}

function locationsForPoints(
  points: SamplePoint[],
  times: string[],
  rows: Record<string, number | string>[],
) {
  return points.map((p) => ({
    latitude: p.lat,
    longitude: p.lon,
    elevation: 200,
    hourly: hourlySeries(times, rows),
  }));
}

describe("FR-04, NFR-01 Open-Meteo provider", () => {
  it("FR-04, NFR-01: one forecast request with nine rounded coordinate pairs and hourly variables", async () => {
    const points = sampleRoute(epwr, epjg, flight).slice(0, 9);
    expect(points).toHaveLength(9);
    const requestedUrls: string[] = [];
    const fetchModel = async (url: string): Promise<CachedResponse> => {
      requestedUrls.push(url);
      const payload = locationsForPoints(
        points,
        ["2026-12-02T08:00"],
        [
          {
            visibility: 10_000,
            cloud_cover_low: 0,
            wind_speed_180m: 10,
            wind_direction_180m: 200,
            wind_gusts_10m: 15,
            temperature_2m: 8,
            dew_point_2m: 6,
            freezing_level_height: 3000,
            cape: 0,
            weather_code: 0,
            is_day: 1,
          },
        ],
      );
      return {
        data: payload,
        fetchedAtUtc: "2026-12-02T07:00:00.000Z",
      };
    };

    const provider = new OpenMeteoProvider(fetchModel);
    await provider.getRouteWeather(points, flight);

    expect(requestedUrls).toHaveLength(1);
    const url = new URL(requestedUrls[0]);
    expect(url.hostname).toContain("open-meteo");
    expect(url.searchParams.get("latitude")).toBe(
      points.map((p) => (Math.round(p.lat / 0.05) * 0.05).toFixed(2)).join(","),
    );
    expect(url.searchParams.get("longitude")).toBe(
      points.map((p) => (Math.round(p.lon / 0.05) * 0.05).toFixed(2)).join(","),
    );
    const hourly = url.searchParams.get("hourly") ?? "";
    for (const token of [
      "visibility",
      "cloud_cover_low",
      "wind_speed_10m",
      "wind_gusts_10m",
      "weather_code",
    ]) {
      expect(hourly).toContain(token);
    }
  });

  it("FR-04: ETA 08:20Z uses 08:00Z values and ETA 08:40Z uses 09:00Z values", async () => {
    const points: SamplePoint[] = [
      {
        ...epwr,
        index: 0,
        distanceFromStartKm: 0,
        etaUtc: "2026-12-02T08:20:00.000Z",
      },
      {
        ...epjg,
        index: 1,
        distanceFromStartKm: 50,
        etaUtc: "2026-12-02T08:40:00.000Z",
      },
    ];
    const times = ["2026-12-02T08:00", "2026-12-02T09:00"];
    const rows = [
      {
        visibility: 7000,
        cloud_cover_low: 0,
        wind_speed_180m: 8,
        wind_direction_180m: 180,
        wind_gusts_10m: 12,
        temperature_2m: 5,
        dew_point_2m: 4,
        freezing_level_height: 2000,
        cape: 0,
        weather_code: 0,
        is_day: 1,
      },
      {
        visibility: 5000,
        cloud_cover_low: 0,
        wind_speed_180m: 8,
        wind_direction_180m: 180,
        wind_gusts_10m: 12,
        temperature_2m: 5,
        dew_point_2m: 4,
        freezing_level_height: 2000,
        cape: 0,
        weather_code: 0,
        is_day: 1,
      },
    ];
    const fetchModel = async (): Promise<CachedResponse> => ({
      data: locationsForPoints(points, times, rows),
      fetchedAtUtc: "2026-12-02T07:00:00.000Z",
    });

    const result = await new OpenMeteoProvider(fetchModel).getRouteWeather(
      points,
      flight,
    );
    expect(result.points[0].visibilityM).toBe(7000);
    expect(result.points[0].validTimeUtc).toBe("2026-12-02T08:00:00.000Z");
    expect(result.points[1].visibilityM).toBe(5000);
    expect(result.points[1].validTimeUtc).toBe("2026-12-02T09:00:00.000Z");
  });

  it("FR-04: missing forecast hour returns point without weather values", async () => {
    const points: SamplePoint[] = [
      {
        ...epwr,
        index: 0,
        distanceFromStartKm: 0,
        etaUtc: "2026-12-02T08:10:00.000Z",
      },
      {
        ...epjg,
        index: 1,
        distanceFromStartKm: 40,
        etaUtc: "2026-12-02T08:50:00.000Z",
      },
    ];
    const fetchModel = async (): Promise<CachedResponse> => ({
      data: [
        {
          latitude: points[0].lat,
          longitude: points[0].lon,
          elevation: 200,
          hourly: hourlySeries(
            ["2026-12-02T08:00"],
            [
              {
                visibility: 8000,
                cloud_cover_low: 0,
                wind_speed_180m: 10,
                wind_direction_180m: 200,
                wind_gusts_10m: 15,
                temperature_2m: 8,
                dew_point_2m: 6,
                freezing_level_height: 3000,
                cape: 0,
                weather_code: 0,
                is_day: 1,
              },
            ],
          ),
        },
        {
          latitude: points[1].lat,
          longitude: points[1].lon,
          elevation: 200,
          hourly: { time: ["2026-12-02T08:00"] },
        },
      ],
      fetchedAtUtc: "2026-12-02T07:00:00.000Z",
    });

    const result = await new OpenMeteoProvider(fetchModel).getRouteWeather(
      points,
      flight,
    );
    expect(result.points[0].visibilityM).toBe(8000);
    expect(result.points[1].visibilityM).toBeNull();
    expect(result.points[1].validTimeUtc).toBe("2026-12-02T09:00:00.000Z");
  });

  it("FR-04: Open-Meteo failure after retry throws WeatherProviderUnavailableError", async () => {
    const points = sampleRoute(epwr, epjg, flight);
    const fetchModel = vi.fn(async () => {
      throw new Error("down");
    });
    const provider = new OpenMeteoProvider(fetchModel);
    await expect(
      provider.getRouteWeather(points, flight),
    ).rejects.toBeInstanceOf(WeatherProviderUnavailableError);
  });

  it("FR-04, NFR-01: identical Open-Meteo URL for matching 0.05° cells and forecast hours", () => {
    const dep = "2026-12-02T07:30:00.000Z";
    const routeA: SamplePoint[] = [
      {
        lat: 51.1027,
        lon: 16.8858,
        index: 0,
        distanceFromStartKm: 0,
        etaUtc: dep,
      },
      {
        lat: 50.8989,
        lon: 15.7856,
        index: 1,
        distanceFromStartKm: 50,
        etaUtc: "2026-12-02T08:00:00.000Z",
      },
    ];
    const routeB: SamplePoint[] = [
      {
        lat: 51.104,
        lon: 16.887,
        index: 0,
        distanceFromStartKm: 0,
        etaUtc: dep,
      },
      {
        lat: 50.897,
        lon: 15.784,
        index: 1,
        distanceFromStartKm: 50,
        etaUtc: "2026-12-02T08:00:00.000Z",
      },
    ];
    expect(buildForecastUrl(routeA)).toBe(buildForecastUrl(routeB));
  });
});
