import { describe, expect, it } from "vitest";
import type { FlightParams } from "@/domain/types";
import {
  estimateCeilingFtAgl,
  emptyPointWeather,
  toPointWeather,
} from "./openMeteoMapping";

const flight1000: FlightParams = {
  departureTimeUtc: "2026-12-02T07:30:00.000Z",
  cruiseSpeedKt: 100,
  cruiseAltitudeFtAgl: 1000,
};

const flight200: FlightParams = {
  ...flight1000,
  cruiseAltitudeFtAgl: 200,
};

describe("FR-04 Open-Meteo mapping", () => {
  it("FR-04: 88% cloud cover with T 3.1°C and Td 0.85°C yields ceiling 900 ft estimated", () => {
    const ceiling = estimateCeilingFtAgl(88, 3.1, 0.85);
    expect(ceiling).toBe(900);
  });

  it("FR-04: 62.5% cover with T 8°C and Td 5°C yields ceiling 1200 ft", () => {
    expect(estimateCeilingFtAgl(62.5, 8, 5)).toBe(1200);
  });

  it("FR-04: 62.4% low cloud cover yields ceiling NONE", () => {
    expect(estimateCeilingFtAgl(62.4, 8, 5)).toBe("NONE");
  });

  it("FR-04: cruise 200 ft AGL uses 80 m wind level and 10 m gusts in kt", () => {
    const wx = toPointWeather(
      {
        validTimeUtc: "2026-12-02T08:00:00.000Z",
        elevationM: 120,
        fields: {
          cloud_cover_low: 0,
          temperature_2m: 10,
          dew_point_2m: 8,
          wind_speed_10m: 5,
          wind_speed_80m: 12,
          wind_speed_120m: 14,
          wind_speed_180m: 18,
          wind_direction_80m: 220,
          wind_direction_180m: 240,
          wind_gusts_10m: 20,
          visibility: 8000,
          is_day: 1,
        },
      },
      flight200,
    );
    expect(wx.windLevelM).toBe(80);
    expect(wx.windSpeedKt).toBe(12);
    expect(wx.windDirectionDeg).toBe(220);
    expect(wx.windGustKt).toBe(20);
  });

  it("FR-04: cruise 1000 ft AGL uses 180 m wind level", () => {
    const wx = toPointWeather(
      {
        validTimeUtc: "2026-12-02T08:00:00.000Z",
        elevationM: 120,
        fields: {
          cloud_cover_low: 0,
          temperature_2m: 10,
          dew_point_2m: 8,
          wind_speed_80m: 12,
          wind_speed_180m: 18,
          wind_direction_180m: 250,
          wind_gusts_10m: 22,
          visibility: 8000,
          is_day: 1,
        },
      },
      flight1000,
    );
    expect(wx.windLevelM).toBe(180);
    expect(wx.windSpeedKt).toBe(18);
    expect(wx.windDirectionDeg).toBe(250);
  });

  it("FR-04: model hour maps visibility, freezing level, CAPE, weather code and MODEL source", () => {
    const wx = toPointWeather(
      {
        validTimeUtc: "2026-12-02T08:00:00.000Z",
        elevationM: 200,
        fields: {
          visibility: 4000,
          cloud_cover_low: 10,
          temperature_2m: 5,
          dew_point_2m: 4,
          freezing_level_height: 1000,
          cape: 350,
          weather_code: 61,
          wind_speed_180m: 8,
          wind_direction_180m: 180,
          wind_gusts_10m: 12,
          temperature_1000hPa: 8,
          geopotential_height_1000hPa: 100,
          temperature_925hPa: 6,
          geopotential_height_925hPa: 800,
          is_day: 1,
        },
      },
      flight1000,
    );
    expect(wx.visibilityM).toBe(4000);
    expect(wx.freezingLevelFtAmsl).toBeGreaterThanOrEqual(3280);
    expect(wx.freezingLevelFtAmsl).toBeLessThanOrEqual(3282);
    expect(wx.capeJkg).toBe(350);
    expect(wx.weatherCode).toBe(61);
    expect(wx.source).toBe("MODEL");
    expect(wx.raw).toBeUndefined();
    expect(wx.tempAtCruiseC).not.toBeNull();
  });

  it("FR-04: missing hour values return empty point weather for the rule engine", () => {
    const empty = emptyPointWeather("2026-12-02T09:00:00.000Z", true);
    expect(empty.visibilityM).toBeNull();
    expect(empty.ceilingEstimated).toBe(false);
    expect(empty.source).toBe("MODEL");
    expect(empty.validTimeUtc).toBe("2026-12-02T09:00:00.000Z");
  });
});
