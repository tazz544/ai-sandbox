import { useTimeFormat } from "@/shared/timeFormat";

const coordNumber = new Intl.NumberFormat("pl-PL", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

export function formatLatitude(lat: number): string {
  const abs = coordNumber.format(Math.abs(lat));
  return `${abs}° ${lat >= 0 ? "N" : "S"}`;
}

export function formatLongitude(lon: number): string {
  const abs = coordNumber.format(Math.abs(lon));
  return `${abs}° ${lon >= 0 ? "E" : "W"}`;
}

export function formatCoordinates(lat: number, lon: number): string {
  return `${formatLatitude(lat)}, ${formatLongitude(lon)}`;
}

export function formatDistanceKm(km: number): string {
  const rounded = Math.round(km * 10) / 10;
  const formatted = new Intl.NumberFormat("pl-PL", {
    minimumFractionDigits: rounded % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 1,
  }).format(rounded);
  return `${formatted} km`;
}

export function formatDistanceNm(nm: number): string {
  return new Intl.NumberFormat("pl-PL", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(nm);
}

export function formatDegrees(deg: number): string {
  return `${Math.round(deg)}°`;
}

export function formatFlightMinutes(minutes: number): string {
  const rounded = Math.round(minutes);
  return `${rounded} min`;
}

export function formatWaypointLabel(lat: number, lon: number): string {
  return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
}

export function formatDateTimeLocal(
  isoUtc: string,
  timeZone: string,
  mode: "local" | "utc",
): string {
  const date = new Date(isoUtc);
  if (mode === "utc") {
    return new Intl.DateTimeFormat("pl-PL", {
      timeZone: "UTC",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    })
      .format(date)
      .replace("UTC", "Z");
  }
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const integerPl = new Intl.NumberFormat("pl-PL", {
  maximumFractionDigits: 0,
});

const oneDecimalCommaPl = new Intl.NumberFormat("pl-PL", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatKilometersWhole(km: number): string {
  return `${integerPl.format(Math.round(km))} km`;
}

export function formatNauticalMilesComma(nm: number): string {
  return `${oneDecimalCommaPl.format(nm)} NM`;
}

export function formatMinutesRounded(minutes: number): string {
  return `${integerPl.format(Math.round(minutes))} min`;
}

export function formatKnots(kt: number): string {
  return `${integerPl.format(Math.round(kt))} kt`;
}

export function formatFeet(ft: number): string {
  return `${integerPl.format(Math.round(ft))} ft`;
}

export function formatFeetAgl(ft: number): string {
  return `${integerPl.format(Math.round(ft))} ft AGL`;
}

export function formatMeters(m: number): string {
  return `${integerPl.format(Math.round(m))} m`;
}

export function formatWindAndGust(
  windKt: number | null,
  gustKt: number | null,
): string {
  const wind =
    windKt === null ? "—" : String(integerPl.format(Math.round(windKt)));
  const gust =
    gustKt === null ? "—" : String(integerPl.format(Math.round(gustKt)));
  return `${wind} / ${gust} kt`;
}

export function formatDateShort(isoUtc: string, timeZone: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "numeric",
  }).format(new Date(isoUtc));
}

export function formatTimeHm(isoUtc: string, timeZone: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(isoUtc));
}

export function formatTimeHmZ(isoUtc: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone: "UTC",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date(isoUtc))
    .concat("Z");
}

export function formatFetchedAt(isoUtc: string, timeZone: string): string {
  const date = new Intl.DateTimeFormat("pl-PL", {
    timeZone,
    day: "numeric",
    month: "numeric",
  }).format(new Date(isoUtc));
  const time = formatTimeHm(isoUtc, timeZone);
  return `${date}, ${time}`;
}

export function formatDistanceKmWithNm(km: number, nm: number): string {
  return `${formatKilometersWhole(km)} · ${formatNauticalMilesComma(nm)}`;
}

export function useFormattedDateTime(isoUtc: string): {
  primary: string;
  secondary: string | null;
} {
  const { timeFormat } = useTimeFormat();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (timeFormat === "utc") {
    return {
      primary: formatDateTimeLocal(isoUtc, timeZone, "utc"),
      secondary: formatDateTimeLocal(isoUtc, timeZone, "local"),
    };
  }
  return {
    primary: formatDateTimeLocal(isoUtc, timeZone, "local"),
    secondary: formatDateTimeLocal(isoUtc, timeZone, "utc"),
  };
}
