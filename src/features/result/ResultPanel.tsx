"use client";

import type { RouteAssessment } from "@/domain/types";
import { VerdictCard } from "@/features/result/VerdictCard";
import { formatDateShort, formatTimeHm, formatTimeHmZ } from "@/shared/format";
import { texts } from "@/shared/texts";
import { useTimeFormat } from "@/shared/timeFormat";
import { Button } from "@/shared/ui/button";

type ResultPanelProps = {
  assessment: RouteAssessment;
  onEditRoute: () => void;
};

export function ResultPanel({ assessment, onEditRoute }: ResultPanelProps) {
  const { timeFormat } = useTimeFormat();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const departure = assessment.request.flight.departureTimeUtc;
  const departureLine =
    timeFormat === "utc"
      ? formatTimeHmZ(departure)
      : `${formatDateShort(departure, timeZone)}, ${formatTimeHm(departure, timeZone)} (${formatTimeHmZ(departure)})`;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold leading-snug">
              {texts.result.heading(
                assessment.request.from.label,
                assessment.request.to.label,
              )}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {texts.result.subline(
                assessment.request.from.icao,
                assessment.request.to.icao,
                departureLine,
                assessment.request.flight.cruiseSpeedKt,
                assessment.request.flight.cruiseAltitudeFtAgl,
              )}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onEditRoute}
          >
            {texts.result.editRoute}
          </Button>
        </div>
      </header>
      <VerdictCard assessment={assessment} />
    </div>
  );
}
