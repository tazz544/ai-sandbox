import type { RouteAssessment, Status } from "@/domain/types";
import { countByStatus } from "@/features/result/segmentCounts";
import { StatusIcon } from "@/shared/StatusBadge";
import { texts } from "@/shared/texts";
import { cn } from "@/shared/utils";

const barClass: Record<Status, string> = {
  GO: "bg-status-go",
  MARGINAL: "bg-status-marginal",
  NO_GO: "bg-status-no-go",
  UNKNOWN: "bg-status-unknown",
};

const counterStatusOrder: Status[] = ["GO", "MARGINAL", "NO_GO", "UNKNOWN"];

type SegmentsBarProps = {
  assessment: RouteAssessment;
  className?: string;
};

export function SegmentsBar({ assessment, className }: SegmentsBarProps) {
  const counts = countByStatus(assessment);
  const totalKm = Math.round(assessment.distanceKm);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-foreground">
          {texts.result.segmentsTitle}
        </span>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {texts.result.segmentsRange(totalKm)}
        </span>
      </div>
      <div
        className="flex h-2.5 gap-0.5 overflow-hidden rounded-sm"
        aria-hidden
      >
        {assessment.segments.map((segment, index) => (
          <span
            key={index}
            className={cn(
              "min-w-px flex-1 rounded-sm",
              barClass[segment.status],
            )}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {counterStatusOrder.map((status) => {
          if (status === "UNKNOWN" && counts.UNKNOWN === 0) {
            return null;
          }
          return (
            <li key={status} className="inline-flex items-center gap-1.5">
              <StatusIcon status={status} size={16} />
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {counts[status]}
              </span>
              {texts.status[status]}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
