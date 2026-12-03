import { aggregate } from "@/domain/assess";
import { greatCircle } from "@/domain/geometry/greatCircle";
import { sampleRoute } from "@/domain/geometry/sampleRoute";
import { builtInProfiles, standardVfrProfile } from "@/domain/profiles";
import type { RouteAssessment, RouteRequest } from "@/domain/types";
import type { WeatherProvider } from "@/infrastructure/weather/WeatherProvider";

/**
 * Steps 3–6 of the request flow (PROJECT-SPEC.md §6): route summary and sample points,
 * weather for all points, rule engine. A profile id that is not built in is assessed
 * with `standard-vfr` (Q1). `WeatherProviderUnavailableError` is passed on to the caller.
 */
export async function assessRoute(
  request: RouteRequest,
  provider: WeatherProvider,
  now: () => Date = () => new Date(),
): Promise<RouteAssessment> {
  const { from, to, flight } = request;
  const summary = greatCircle(from, to, flight.cruiseSpeedKt);
  const samplePoints = sampleRoute(from, to, flight);

  const weather = await provider.getRouteWeather(samplePoints, flight);

  const profile =
    builtInProfiles.find((p) => p.id === request.profileId) ??
    standardVfrProfile;

  const { points, segments, verdict, reasons } = aggregate(
    samplePoints.map((point, index) => ({
      point,
      weather: weather.points[index],
    })),
    profile,
    flight,
  );

  return {
    request,
    distanceKm: summary.distanceKm,
    distanceNm: summary.distanceNm,
    trueCourseDeg: summary.trueCourseDeg,
    flightTimeMin: summary.flightTimeMin,
    points,
    segments,
    verdict,
    reasons,
    dataSources: weather.dataSources.map(({ name, fetchedAtUtc }) => ({
      name,
      fetchedAtUtc,
    })),
    generatedAtUtc: now().toISOString(),
  };
}
