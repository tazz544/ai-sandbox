import { describe, expect, it } from "vitest";
import { assessRoute } from "@/app/api/_lib/assessRoute";
import type {
  FlightParams,
  PointWeather,
  RouteRequest,
  SamplePoint,
} from "@/domain/types";
import type {
  RouteWeather,
  WeatherProvider,
} from "@/infrastructure/weather/WeatherProvider";
import { sampleRoute } from "@/domain/geometry/sampleRoute";

const routeRequest: RouteRequest = {
  from: { lat: 50, lon: 19, label: "A" },
  to: { lat: 50.8543, lon: 19, label: "B" },
  flight: {
    departureTimeUtc: "2026-12-02T07:30:00.000Z",
    cruiseSpeedKt: 100,
    cruiseAltitudeFtAgl: 1000,
  },
  profileId: "standard-vfr",
};

const flight: FlightParams = routeRequest.flight;

function goWeather(etaUtc: string): PointWeather {
  return {
    visibilityM: 6000,
    ceilingFtAgl: "NONE",
    ceilingEstimated: false,
    windSpeedKt: 5,
    windDirectionDeg: 90,
    windGustKt: 5,
    tempAtCruiseC: 10,
    freezingLevelFtAmsl: 10_000,
    capeJkg: 0,
    weatherCode: 0,
    isDay: true,
    source: "MODEL",
    validTimeUtc: etaUtc,
  };
}

function noDataWeather(etaUtc: string): PointWeather {
  return {
    visibilityM: null,
    ceilingFtAgl: null,
    ceilingEstimated: false,
    windSpeedKt: null,
    windDirectionDeg: null,
    windGustKt: null,
    tempAtCruiseC: null,
    freezingLevelFtAmsl: null,
    capeJkg: null,
    weatherCode: null,
    isDay: true,
    source: "MODEL",
    validTimeUtc: etaUtc,
  };
}

function providerFromPoints(
  build: (point: SamplePoint, index: number) => PointWeather,
): WeatherProvider {
  return {
    async getRouteWeather(points): Promise<RouteWeather> {
      return {
        points: points.map(build),
        dataSources: [
          {
            name: "test",
            fetchedAtUtc: "2026-12-02T07:00:00.000Z",
            kind: "MODEL",
            status: "OK",
          },
        ],
      };
    },
  };
}

describe("FR-03 assessRoute", () => {
  it("FR-03: low visibility at point 4 yields NO_GO with R-VIS reason", async () => {
    const points = sampleRoute(routeRequest.from, routeRequest.to, flight);
    const assessment = await assessRoute(
      routeRequest,
      providerFromPoints((point, index) =>
        index === 4
          ? { ...goWeather(point.etaUtc), visibilityM: 1000 }
          : goWeather(point.etaUtc),
      ),
    );
    expect(assessment.points[4].status).toBe("NO_GO");
    expect(assessment.segments[3].status).toBe("NO_GO");
    expect(assessment.segments[4].status).toBe("NO_GO");
    expect(assessment.verdict).toBe("NO_GO");
    expect(assessment.reasons[0]).toMatchObject({
      ruleId: "R-VIS",
      status: "NO_GO",
      value: 1000,
      threshold: 1500,
    });
    expect(points).toHaveLength(11);
  });

  it("FR-04: missing data at point 4 yields UNKNOWN and MARGINAL verdict", async () => {
    const assessment = await assessRoute(
      routeRequest,
      providerFromPoints((point, index) =>
        index === 4 ? noDataWeather(point.etaUtc) : goWeather(point.etaUtc),
      ),
    );
    expect(assessment.points[4].status).toBe("UNKNOWN");
    expect(assessment.verdict).toBe("MARGINAL");
  });

  it("FR-03: conservative profile is stricter at 6000 m visibility", async () => {
    const good = providerFromPoints((point) => goWeather(point.etaUtc));
    const standard = await assessRoute(
      { ...routeRequest, profileId: "standard-vfr" },
      good,
    );
    const conservative = await assessRoute(
      { ...routeRequest, profileId: "conservative" },
      good,
    );
    const unknownProfile = await assessRoute(
      { ...routeRequest, profileId: "custom-local" },
      good,
    );
    expect(standard.verdict).toBe("GO");
    expect(conservative.verdict).toBe("MARGINAL");
    expect(unknownProfile.verdict).toBe("GO");
    expect(standard.points[0].weather.visibilityM).toBe(6000);
    expect(conservative.points[0].weather.visibilityM).toBe(6000);
  });
});
