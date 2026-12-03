import { sunTimes } from "@/domain/rules/daylight";
import type { FlightParams, SamplePoint } from "@/domain/types";
import {
  fetchModelForecast,
  type CachedResponse,
} from "@/infrastructure/weather/cachedRequests";
import {
  emptyPointWeather,
  toPointWeather,
  type OpenMeteoHourSlice,
} from "@/infrastructure/weather/openMeteoMapping";
import {
  formatCoord,
  hourIndexInSeries,
  openMeteoHourLabel,
  validTimeUtcForEta,
} from "@/infrastructure/weather/weatherTime";
import type {
  RouteDataSource,
  RouteWeather,
  WeatherProvider,
} from "./WeatherProvider";
import { WeatherProviderUnavailableError } from "./WeatherProvider";

const OPEN_METEO_FORECAST = "https://api.open-meteo.com/v1/forecast";

const HOURLY_VARS = [
  "visibility",
  "cloud_cover_low",
  "wind_speed_10m",
  "wind_speed_80m",
  "wind_speed_120m",
  "wind_speed_180m",
  "wind_direction_10m",
  "wind_direction_80m",
  "wind_direction_120m",
  "wind_direction_180m",
  "wind_gusts_10m",
  "temperature_2m",
  "dew_point_2m",
  "freezing_level_height",
  "cape",
  "weather_code",
  "is_day",
  "temperature_1000hPa",
  "temperature_925hPa",
  "temperature_850hPa",
  "temperature_700hPa",
  "geopotential_height_1000hPa",
  "geopotential_height_925hPa",
  "geopotential_height_850hPa",
  "geopotential_height_700hPa",
].join(",");

type FetchModelForecast = (url: string) => Promise<CachedResponse>;

interface OpenMeteoLocationResponse {
  latitude: number;
  longitude: number;
  elevation?: number;
  hourly: {
    time: string[];
    [key: string]: unknown;
  };
}

function buildForecastUrl(points: SamplePoint[]): string {
  const latitudes = points.map((p) => formatCoord(p.lat)).join(",");
  const longitudes = points.map((p) => formatCoord(p.lon)).join(",");

  const validTimes = points.map((p) => validTimeUtcForEta(p.etaUtc));
  const start = validTimes.reduce((a, b) => (a < b ? a : b));
  const end = validTimes.reduce((a, b) => (a > b ? a : b));

  const url = new URL(OPEN_METEO_FORECAST);
  url.searchParams.set("latitude", latitudes);
  url.searchParams.set("longitude", longitudes);
  url.searchParams.set("hourly", HOURLY_VARS);
  url.searchParams.set("wind_speed_unit", "kn");
  url.searchParams.set("timezone", "GMT");
  url.searchParams.set("start_hour", openMeteoHourLabel(start));
  url.searchParams.set("end_hour", openMeteoHourLabel(end));
  return url.toString();
}

function sliceHour(
  location: OpenMeteoLocationResponse,
  hourIndex: number,
  validTimeUtc: string,
): OpenMeteoHourSlice {
  const fields: Record<string, unknown> = {};
  for (const [key, series] of Object.entries(location.hourly)) {
    if (key === "time" || !Array.isArray(series)) {
      continue;
    }
    fields[key] = series[hourIndex];
  }
  return {
    validTimeUtc,
    fields,
    elevationM: location.elevation ?? 0,
  };
}

export class OpenMeteoProvider implements WeatherProvider {
  private readonly fetchModel: FetchModelForecast;

  constructor(fetchModel: FetchModelForecast = fetchModelForecast) {
    this.fetchModel = fetchModel;
  }

  async getRouteWeather(
    points: SamplePoint[],
    flight: FlightParams,
  ): Promise<RouteWeather> {
    if (points.length === 0) {
      return { points: [], dataSources: [] };
    }

    const url = buildForecastUrl(points);

    let payload: CachedResponse;
    try {
      payload = await this.fetchModel(url);
    } catch {
      throw new WeatherProviderUnavailableError();
    }

    const locations = payload.data as OpenMeteoLocationResponse[];
    if (!Array.isArray(locations) || locations.length !== points.length) {
      throw new WeatherProviderUnavailableError();
    }

    const weatherPoints = points.map((point, index) => {
      const validTimeUtc = validTimeUtcForEta(point.etaUtc);
      const location = locations[index];
      const times = location.hourly?.time ?? [];
      const hourIndex = hourIndexInSeries(times, validTimeUtc);
      const { isDay } = sunTimes(point, point.etaUtc);

      if (hourIndex < 0) {
        return emptyPointWeather(validTimeUtc, isDay);
      }

      const slice = sliceHour(location, hourIndex, validTimeUtc);
      const model = toPointWeather(slice, flight);
      return { ...model, isDay };
    });

    const dataSource: RouteDataSource = {
      name: "Open-Meteo",
      fetchedAtUtc: payload.fetchedAtUtc,
      kind: "MODEL",
      status: "OK",
    };

    return {
      points: weatherPoints,
      dataSources: [dataSource],
    };
  }
}

export { buildForecastUrl };
