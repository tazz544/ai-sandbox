import {
  DEFAULT_MOCK_SCENARIO,
  MockWeatherProvider,
  assertMockScenarioName,
} from "@/infrastructure/weather/MockWeatherProvider";
import { OpenMeteoProvider } from "@/infrastructure/weather/OpenMeteoProvider";
import { AviationWeatherProvider } from "@/infrastructure/weather/AviationWeatherProvider";
import type { WeatherProvider } from "./WeatherProvider";

export function getWeatherProvider(scenario?: string): WeatherProvider {
  if (scenario !== undefined && scenario !== "") {
    return new MockWeatherProvider(assertMockScenarioName(scenario));
  }

  if (process.env.WEATHER_PROVIDER === "mock") {
    return new MockWeatherProvider(DEFAULT_MOCK_SCENARIO);
  }

  return new AviationWeatherProvider(new OpenMeteoProvider());
}
