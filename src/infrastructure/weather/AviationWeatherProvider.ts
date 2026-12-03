import type { FlightParams, SamplePoint, Station } from "@/domain/types";
import {
  getMetar,
  getTaf,
  type FetchMetar,
  type FetchTaf,
  type MetarReport,
  type TafReport,
} from "@/infrastructure/weather/aviationWeatherReports";
import { fetchMetar, fetchTaf } from "@/infrastructure/weather/cachedRequests";
import { mergeWeather } from "@/infrastructure/weather/mergeWeather";
import { findNearestStation } from "@/infrastructure/weather/stations";
import type {
  RouteDataSource,
  RouteWeather,
  WeatherProvider,
} from "./WeatherProvider";

interface AviationReports {
  metarA: MetarReport | null;
  tafA: TafReport | null;
  metarB: MetarReport | null;
  tafB: TafReport | null;
}

export class AviationWeatherProvider implements WeatherProvider {
  private readonly inner: WeatherProvider;
  private readonly fetchMetarFn: FetchMetar;
  private readonly fetchTafFn: FetchTaf;
  private readonly now: () => Date;

  constructor(
    inner: WeatherProvider,
    options: {
      fetchMetar?: FetchMetar;
      fetchTaf?: FetchTaf;
      now?: () => Date;
    } = {},
  ) {
    this.inner = inner;
    this.fetchMetarFn = options.fetchMetar ?? fetchMetar;
    this.fetchTafFn = options.fetchTaf ?? fetchTaf;
    this.now = options.now ?? (() => new Date());
  }

  async getRouteWeather(
    points: SamplePoint[],
    flight: FlightParams,
  ): Promise<RouteWeather> {
    const base = await this.inner.getRouteWeather(points, flight);
    if (points.length === 0) {
      return base;
    }

    const now = this.now();
    const pointA = points[0];
    const pointB = points[points.length - 1];
    const stationA = findNearestStation(pointA);
    const stationB = points.length > 1 ? findNearestStation(pointB) : stationA;

    const extraSources: RouteDataSource[] = [];
    const reports: AviationReports = {
      metarA: null,
      tafA: null,
      metarB: null,
      tafB: null,
    };

    const jobs: Promise<void>[] = [];

    const scheduleStation = (
      station: Station | null,
      point: "A" | "B",
      skipMetar: boolean,
    ) => {
      if (!station) {
        extraSources.push({
          name: "AviationWeather",
          fetchedAtUtc: now.toISOString(),
          kind: "METAR",
          status: "NO_STATION",
          point,
        });
        extraSources.push({
          name: "AviationWeather",
          fetchedAtUtc: now.toISOString(),
          kind: "TAF",
          status: "NO_STATION",
          point,
        });
        return;
      }

      if (!skipMetar) {
        jobs.push(
          getMetar(station.icao, this.fetchMetarFn)
            .then(({ report, fetchedAtUtc }) => {
              if (point === "A") {
                reports.metarA = report;
              } else {
                reports.metarB = report;
              }
              extraSources.push({
                name: "AviationWeather",
                fetchedAtUtc,
                kind: "METAR",
                status: "OK",
                point,
                stationIcao: station.icao,
                issuedAtUtc: report.observationTimeUtc,
              });
            })
            .catch(() => {
              extraSources.push({
                name: "AviationWeather",
                fetchedAtUtc: now.toISOString(),
                kind: "METAR",
                status: "UNAVAILABLE",
                point,
              });
            }),
        );
      }

      jobs.push(
        getTaf(station.icao, this.fetchTafFn)
          .then(({ report, fetchedAtUtc }) => {
            if (point === "A") {
              reports.tafA = report;
            } else {
              reports.tafB = report;
            }
            extraSources.push({
              name: "AviationWeather",
              fetchedAtUtc,
              kind: "TAF",
              status: "OK",
              point,
              stationIcao: station.icao,
              issuedAtUtc: report.issuedAtUtc,
            });
          })
          .catch(() => {
            extraSources.push({
              name: "AviationWeather",
              fetchedAtUtc: now.toISOString(),
              kind: "TAF",
              status: "UNAVAILABLE",
              point,
            });
          }),
      );
    };

    scheduleStation(stationA, "A", false);
    scheduleStation(
      stationB,
      "B",
      stationB !== null && stationA?.icao === stationB?.icao,
    );

    await Promise.allSettled(jobs);

    const mergedPoints = base.points.map((wx, index) => {
      if (index === 0) {
        return mergeWeather(
          wx,
          { role: "A", etaUtc: points[0].etaUtc, now, flight },
          reports.metarA,
          reports.tafA,
        );
      }
      if (index === points.length - 1 && points.length > 1) {
        return mergeWeather(
          wx,
          { role: "B", etaUtc: pointB.etaUtc, now, flight },
          reports.metarB,
          reports.tafB,
        );
      }
      return wx;
    });

    return {
      points: mergedPoints,
      dataSources: [...base.dataSources, ...extraSources],
    };
  }
}
