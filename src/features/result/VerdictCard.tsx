import type { RouteAssessment } from "@/domain/types";
import { builtInProfiles } from "@/domain/profiles";
import { SegmentsBar } from "@/features/result/SegmentsBar";
import { hasIncompleteData } from "@/features/result/segmentCounts";
import {
  formatDegrees,
  formatDistanceKmWithNm,
  formatMinutesRounded,
  useFormattedDateTime,
} from "@/shared/format";
import { StatusBadge } from "@/shared/StatusBadge";
import { texts } from "@/shared/texts";
import { cn } from "@/shared/utils";

type VerdictCardProps = {
  assessment: RouteAssessment;
  className?: string;
};

function verdictSummary(
  assessment: RouteAssessment,
  profileName: string,
): string {
  switch (assessment.verdict) {
    case "GO":
      return texts.result.verdictSummaryGo(
        assessment.segments.length,
        profileName,
      );
    case "MARGINAL":
      return texts.result.verdictSummaryMarginal;
    case "NO_GO":
      return texts.result.verdictSummaryNoGo;
    default:
      return texts.result.verdictSummaryUnknown;
  }
}

export function VerdictCard({ assessment, className }: VerdictCardProps) {
  const profile =
    builtInProfiles.find((p) => p.id === assessment.request.profileId) ??
    builtInProfiles[0];
  const lastPoint = assessment.points.at(-1);
  const etaIso =
    lastPoint?.point.etaUtc ?? assessment.request.flight.departureTimeUtc;
  const eta = useFormattedDateTime(etaIso);
  const incomplete = hasIncompleteData(assessment);

  return (
    <section
      className={cn(
        "flex flex-col gap-4 rounded-xl border border-border bg-card p-4",
        className,
      )}
      aria-labelledby="verdict-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2
          id="verdict-heading"
          className="text-sm font-medium text-muted-foreground"
        >
          {texts.result.verdictTitle}
        </h2>
        {incomplete ? (
          <span className="rounded-md border border-dashed border-border-strong px-2 py-0.5 text-xs text-muted-foreground">
            {texts.status.incompleteData}
          </span>
        ) : null}
      </div>
      <StatusBadge status={assessment.verdict} size="lg" />
      <p className="text-sm text-foreground-soft">
        {verdictSummary(assessment, profile.name)}
      </p>
      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">{texts.result.distance}</dt>
          <dd className="font-mono tabular-nums">
            {formatDistanceKmWithNm(
              assessment.distanceKm,
              assessment.distanceNm,
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{texts.result.flightTime}</dt>
          <dd>
            <span className="font-mono tabular-nums">
              {formatMinutesRounded(assessment.flightTimeMin)}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {texts.result.flightTimeDetail(
                assessment.request.flight.cruiseSpeedKt,
              )}
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{texts.result.trueCourse}</dt>
          <dd>
            <span className="font-mono tabular-nums">
              {formatDegrees(assessment.trueCourseDeg)}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {texts.result.trueCourseDetail}
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{texts.result.landingEta}</dt>
          <dd>
            <span className="font-mono tabular-nums">{eta.primary}</span>
            {eta.secondary ? (
              <span className="mt-0.5 block font-mono text-xs text-muted-foreground tabular-nums">
                {eta.secondary}
              </span>
            ) : null}
          </dd>
        </div>
      </dl>
      <SegmentsBar assessment={assessment} />
    </section>
  );
}
