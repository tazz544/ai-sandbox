"use client";

import { useMemo } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { greatCircle } from "@/domain/geometry/greatCircle";
import { sampleRoute, SAMPLE_STEP_KM } from "@/domain/geometry/sampleRoute";
import type { RouteRequest } from "@/domain/types";
import {
  formatDegrees,
  formatDistanceKm,
  formatDistanceNm,
  formatFlightMinutes,
} from "@/shared/format";
import { texts } from "@/shared/texts";

function isWaypointSet(point: RouteRequest["from"]): boolean {
  return point.label.trim().length > 0;
}

export function RouteSummary() {
  const { control } = useFormContext<RouteRequest>();
  const from = useWatch({ control, name: "from" });
  const to = useWatch({ control, name: "to" });
  const cruiseSpeedKt = useWatch({ control, name: "flight.cruiseSpeedKt" });

  const summary = useMemo(() => {
    if (!isWaypointSet(from) || !isWaypointSet(to)) {
      return null;
    }
    return greatCircle(from, to, cruiseSpeedKt || 100);
  }, [from, to, cruiseSpeedKt]);

  const points = useMemo(() => {
    if (!summary) {
      return [];
    }
    return sampleRoute(from, to, {
      departureTimeUtc: new Date().toISOString(),
      cruiseSpeedKt: cruiseSpeedKt || 100,
      cruiseAltitudeFtAgl: 1000,
    });
  }, [from, to, summary, cruiseSpeedKt]);

  if (!summary) {
    return null;
  }

  return (
    <div className="grid grid-cols-2 gap-3 text-sm">
      <div>
        <div className="text-xs text-label">
          {texts.planner.summaryDistance}
        </div>
        <div className="font-medium">
          {formatDistanceKm(summary.distanceKm)}{" "}
          <span className="text-muted-foreground">
            {formatDistanceNm(summary.distanceNm)} · ortodroma
          </span>
        </div>
      </div>
      <div>
        <div className="text-xs text-label">{texts.planner.summaryCourse}</div>
        <div className="font-medium">
          {formatDegrees(summary.trueCourseDeg)}{" "}
          <span className="text-muted-foreground">
            {texts.planner.summaryCourseDetail}
          </span>
        </div>
      </div>
      <div>
        <div className="text-xs text-label">
          {texts.planner.summaryFlightTime}
        </div>
        <div className="font-medium">
          {formatFlightMinutes(summary.flightTimeMin)}{" "}
          <span className="text-muted-foreground">
            przy {cruiseSpeedKt} kt, bez wiatru
          </span>
        </div>
      </div>
      <div>
        <div className="text-xs text-label">{texts.planner.summaryPoints}</div>
        <div className="font-medium">
          {points.length}{" "}
          <span className="text-muted-foreground">
            {texts.planner.summaryPointsDetail(
              SAMPLE_STEP_KM,
              Math.max(points.length - 1, 0),
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
