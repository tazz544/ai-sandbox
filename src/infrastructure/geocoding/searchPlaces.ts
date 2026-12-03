import { PLACES_MAX_RESULTS } from "@/domain/schemas";
import type { Station, Waypoint } from "@/domain/types";
import { fetchExternalJson } from "@/infrastructure/fetchExternalJson";
import stationsList from "../../../fixtures/stations.json";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";

export class GeocodingUnavailableError extends Error {
  constructor(message = "Geocoding source unavailable") {
    super(message);
    this.name = "GeocodingUnavailableError";
  }
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/ł/g, "l")
    .toLowerCase();
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

/** Airfields by ICAO code or name from the station list (Q10); ICAO matches come first. */
function searchStations(phrase: string): Waypoint[] {
  const needle = normalize(phrase);
  const matches = (stationsList as Station[])
    .map((station) => {
      const icaoMatch = normalize(station.icao).startsWith(needle);
      const nameMatch = normalize(station.name).includes(needle);
      return { station, icaoMatch, nameMatch };
    })
    .filter(({ icaoMatch, nameMatch }) => icaoMatch || nameMatch);

  matches.sort((a, b) => Number(b.icaoMatch) - Number(a.icaoMatch));

  return matches.map(({ station }) => ({
    label: `${station.name} (${station.icao})`,
    lat: station.lat,
    lon: station.lon,
    icao: station.icao,
  }));
}

interface GeocodingResult {
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  country?: string;
}

function isGeocodingResult(value: unknown): value is GeocodingResult {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const item = value as Record<string, unknown>;
  return (
    typeof item.name === "string" &&
    typeof item.latitude === "number" &&
    typeof item.longitude === "number"
  );
}

/** Places by name from Open-Meteo Geocoding (Q9). */
async function searchGeocoder(phrase: string): Promise<Waypoint[]> {
  const params = new URLSearchParams({
    name: phrase,
    count: String(PLACES_MAX_RESULTS),
    language: "pl",
    format: "json",
  });

  let payload: unknown;
  try {
    payload = await fetchExternalJson(`${GEOCODING_URL}?${params}`);
  } catch {
    throw new GeocodingUnavailableError();
  }

  const results = (payload as { results?: unknown } | null)?.results;
  if (!Array.isArray(results)) {
    return [];
  }

  return results.filter(isGeocodingResult).map((item) => ({
    label: [item.name, item.admin1, item.country]
      .filter((part): part is string => Boolean(part))
      .join(", "),
    lat: round4(item.latitude),
    lon: round4(item.longitude),
  }));
}

/**
 * Places and airfields matching a phrase, at most `PLACES_MAX_RESULTS`: the airfields of the
 * station list first, then the places of the geocoder. With `WEATHER_PROVIDER=mock` only the
 * station list answers (Q11). A geocoder failure is an error only when no airfield matched.
 */
export async function searchPlaces(phrase: string): Promise<Waypoint[]> {
  const airfields = searchStations(phrase);

  if (process.env.WEATHER_PROVIDER === "mock") {
    return airfields.slice(0, PLACES_MAX_RESULTS);
  }

  let places: Waypoint[];
  try {
    places = await searchGeocoder(phrase);
  } catch (error) {
    if (error instanceof GeocodingUnavailableError && airfields.length > 0) {
      places = [];
    } else {
      throw error;
    }
  }

  return [...airfields, ...places].slice(0, PLACES_MAX_RESULTS);
}
