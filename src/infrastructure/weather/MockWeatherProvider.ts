import { sunTimes } from "@/domain/rules/daylight";
import type { FlightParams, PointWeather, SamplePoint } from "@/domain/types";
import clearScenario from "../../../fixtures/scenarios/clear.json";
import fogInValleyScenario from "../../../fixtures/scenarios/fog-in-valley.json";
import stormFrontScenario from "../../../fixtures/scenarios/storm-front.json";
import type { RouteWeather, WeatherProvider } from "./WeatherProvider";

export const MOCK_SCENARIO_NAMES = [
  "clear",
  "fog-in-valley",
  "storm-front",
] as const;

export type MockScenarioName = (typeof MOCK_SCENARIO_NAMES)[number];

export const DEFAULT_MOCK_SCENARIO: MockScenarioName = "clear";

type ScenarioWeatherFields = Omit<PointWeather, "isDay" | "validTimeUtc">;

export interface ScenarioEntry {
  atFraction: number;
  weather: Partial<ScenarioWeatherFields> & {
    source: PointWeather["source"];
    ceilingEstimated: boolean;
  };
}

const scenarios: Record<MockScenarioName, ScenarioEntry[]> = {
  clear: clearScenario as ScenarioEntry[],
  "fog-in-valley": fogInValleyScenario as ScenarioEntry[],
  "storm-front": stormFrontScenario as ScenarioEntry[],
};

function isMockScenarioName(name: string): name is MockScenarioName {
  return Object.hasOwn(scenarios, name);
}

function pickEntry(entries: ScenarioEntry[], fraction: number): ScenarioEntry {
  let best = entries[0];
  let bestDist = Math.abs(fraction - best.atFraction);
  for (const entry of entries) {
    const dist = Math.abs(fraction - entry.atFraction);
    if (dist < bestDist) {
      best = entry;
      bestDist = dist;
    }
  }
  return best;
}

function nearestValidTimeUtc(etaUtc: string): string {
  const t = Date.parse(etaUtc);
  const d = new Date(t);
  const minutes = d.getUTCMinutes();
  const seconds = d.getUTCSeconds();
  const ms = d.getUTCMilliseconds();

  d.setUTCSeconds(0, 0);

  if (minutes > 30 || (minutes === 30 && (seconds > 0 || ms > 0))) {
    d.setUTCMinutes(0);
    d.setUTCHours(d.getUTCHours() + 1);
  } else if (minutes === 30 && seconds === 0 && ms === 0) {
    d.setUTCMinutes(0);
    d.setUTCHours(d.getUTCHours() + 1);
  } else {
    d.setUTCMinutes(0);
  }

  return d.toISOString();
}

function isNoDataEntry(w: ScenarioEntry["weather"]): boolean {
  return (
    w.visibilityM === null &&
    w.ceilingFtAgl === null &&
    w.windSpeedKt === null &&
    w.weatherCode === null
  );
}

function entryToPointWeather(
  entry: ScenarioEntry,
  point: SamplePoint,
): PointWeather {
  const validTimeUtc = nearestValidTimeUtc(point.etaUtc);
  const { isDay } = sunTimes(point, point.etaUtc);
  const w = entry.weather;

  if (isNoDataEntry(w)) {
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
      isDay,
      source: "MODEL",
      validTimeUtc,
    };
  }

  return {
    visibilityM: w.visibilityM ?? null,
    ceilingFtAgl: w.ceilingFtAgl ?? null,
    ceilingEstimated: w.ceilingEstimated,
    windSpeedKt: w.windSpeedKt ?? null,
    windDirectionDeg: w.windDirectionDeg ?? null,
    windGustKt: w.windGustKt ?? null,
    tempAtCruiseC: w.tempAtCruiseC ?? null,
    freezingLevelFtAmsl: w.freezingLevelFtAmsl ?? null,
    capeJkg: w.capeJkg ?? null,
    weatherCode: w.weatherCode ?? null,
    isDay,
    source: w.source,
    validTimeUtc,
    raw: w.raw,
    tempo: w.tempo,
    ceilingEstimate: w.ceilingEstimate,
    windLevelM: w.windLevelM,
  };
}

export class MockWeatherProvider implements WeatherProvider {
  private readonly scenarioName: MockScenarioName;
  private readonly now: () => Date;

  constructor(
    scenarioName: string = DEFAULT_MOCK_SCENARIO,
    now: () => Date = () => new Date(),
  ) {
    if (!isMockScenarioName(scenarioName)) {
      throw new Error(`Unknown weather scenario: ${scenarioName}`);
    }
    this.scenarioName = scenarioName;
    this.now = now;
  }

  async getRouteWeather(
    points: SamplePoint[],
    _flight: FlightParams,
  ): Promise<RouteWeather> {
    void _flight;
    const entries = scenarios[this.scenarioName];
    const routeLengthKm =
      points.length > 0 ? points[points.length - 1].distanceFromStartKm : 0;

    const routePoints = points.map((point) => {
      const fraction =
        routeLengthKm > 0 ? point.distanceFromStartKm / routeLengthKm : 0;
      const entry = pickEntry(entries, fraction);
      return entryToPointWeather(entry, point);
    });

    return {
      points: routePoints,
      dataSources: [
        {
          name: `Scenario: ${this.scenarioName}`,
          fetchedAtUtc: this.now().toISOString(),
          kind: "MODEL",
          status: "OK",
        },
      ],
    };
  }
}

export function assertMockScenarioName(name: string): MockScenarioName {
  if (!isMockScenarioName(name)) {
    throw new Error(`Unknown weather scenario: ${name}`);
  }
  return name;
}
