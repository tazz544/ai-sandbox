import type { FlightParams, PointWeather, SamplePoint } from "@/domain/types";

export type RouteDataSourceKind = "MODEL" | "METAR" | "TAF";

export type RouteDataSourceStatus = "OK" | "NO_STATION" | "UNAVAILABLE";

export interface RouteDataSource {
  name: string;
  fetchedAtUtc: string;
  kind: RouteDataSourceKind;
  status: RouteDataSourceStatus;
  point?: "A" | "B";
  stationIcao?: string;
  issuedAtUtc?: string;
}

export interface RouteWeather {
  points: PointWeather[];
  dataSources: RouteDataSource[];
}

export interface WeatherProvider {
  getRouteWeather(
    points: SamplePoint[],
    flight: FlightParams,
  ): Promise<RouteWeather>;
}

export class WeatherProviderUnavailableError extends Error {
  constructor(message = "Weather provider unavailable") {
    super(message);
    this.name = "WeatherProviderUnavailableError";
  }
}
