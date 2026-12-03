export interface LatLon {
  lat: number;
  lon: number;
}

export interface Waypoint extends LatLon {
  label: string;
  icao?: string;
}

export interface RouteRequest {
  from: Waypoint;
  to: Waypoint;
  flight: FlightParams;
  profileId: string;
}

export interface RouteAssessmentDataSource {
  name: string;
  fetchedAtUtc: string;
}

export interface RouteAssessment {
  request: RouteRequest;
  distanceKm: number;
  distanceNm: number;
  trueCourseDeg: number;
  flightTimeMin: number;
  points: PointAssessment[];
  segments: SegmentAssessment[];
  verdict: Status;
  reasons: RuleResult[];
  dataSources: RouteAssessmentDataSource[];
  generatedAtUtc: string;
}

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "ROUTE_TOO_SHORT"
  | "ROUTE_TOO_LONG"
  | "WEATHER_PROVIDER_UNAVAILABLE"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR"
  | "GEOCODING_UNAVAILABLE";

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}

export interface FlightParams {
  departureTimeUtc: string;
  cruiseSpeedKt: number;
  cruiseAltitudeFtAgl: number;
}

export interface SamplePoint extends LatLon {
  index: number;
  distanceFromStartKm: number;
  etaUtc: string;
}

export type Status = "GO" | "MARGINAL" | "NO_GO" | "UNKNOWN";

export type RuleId =
  | "R-VIS"
  | "R-CEIL"
  | "R-CEIL-ALT"
  | "R-WIND"
  | "R-GUST"
  | "R-GUST-SPREAD"
  | "R-TS"
  | "R-ICE"
  | "R-FZRA"
  | "R-DAYLIGHT";

export interface RuleResult {
  ruleId: string;
  status: Status;
  value: number | null;
  threshold: number | null;
  unit: string;
  message: string;
  pointIndex?: number;
}

export interface Station extends LatLon {
  icao: string;
  name: string;
}

export interface PointWeatherTempo {
  visibilityM?: number | null;
  ceilingFtAgl?: number | "NONE" | null;
  windGustKt?: number | null;
  weatherCode?: number | null;
}

export interface PointWeatherCeilingEstimate {
  cloudCoverLowPct: number;
  temperatureC: number;
  dewPointC: number;
}

export interface PointWeather {
  visibilityM: number | null;
  ceilingFtAgl: number | "NONE" | null;
  ceilingEstimated: boolean;
  windSpeedKt: number | null;
  windDirectionDeg: number | null;
  windGustKt: number | null;
  tempAtCruiseC: number | null;
  freezingLevelFtAmsl: number | null;
  capeJkg: number | null;
  weatherCode: number | null;
  isDay: boolean;
  source: "MODEL" | "METAR" | "TAF" | "MERGED";
  validTimeUtc: string;
  raw?: string;
  tempo?: PointWeatherTempo;
  ceilingEstimate?: PointWeatherCeilingEstimate;
  windLevelM?: number;
}

export interface PointAssessment {
  point: SamplePoint;
  weather: PointWeather;
  rules: RuleResult[];
  status: Status;
}

export interface SegmentAssessment {
  fromIndex: number;
  toIndex: number;
  status: Status;
}

export interface MinimaProfile {
  id: string;
  name: string;
  builtIn: boolean;
  thresholds: Record<RuleId, { noGo?: number; marginal?: number }>;
}
