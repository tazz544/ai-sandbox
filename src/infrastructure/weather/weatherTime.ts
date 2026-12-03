export function roundCoord(value: number): number {
  return Math.round(value / 0.05) * 0.05;
}

export function formatCoord(value: number): string {
  return roundCoord(value).toFixed(2);
}

/** Forecast hour nearest the ETA; at hh:30 exactly the later hour wins (Q15). */
export function validTimeUtcForEta(etaUtc: string): string {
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

export function openMeteoHourLabel(validTimeUtc: string): string {
  return validTimeUtc.slice(0, 16);
}

export function hourIndexInSeries(
  times: string[],
  validTimeUtc: string,
): number {
  const target = Date.parse(validTimeUtc);
  return times.findIndex((t) => {
    const parsed = Date.parse(t.endsWith("Z") ? t : `${t}:00.000Z`);
    return parsed === target;
  });
}
