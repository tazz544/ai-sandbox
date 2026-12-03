import type { RouteAssessment, Status } from "@/domain/types";

export function countByStatus(
  assessment: RouteAssessment,
): Record<Status, number> {
  const counts: Record<Status, number> = {
    GO: 0,
    MARGINAL: 0,
    NO_GO: 0,
    UNKNOWN: 0,
  };
  for (const segment of assessment.segments) {
    counts[segment.status] += 1;
  }
  return counts;
}

export function hasIncompleteData(assessment: RouteAssessment): boolean {
  return (
    assessment.points.some((p) => p.status === "UNKNOWN") ||
    assessment.segments.some((s) => s.status === "UNKNOWN")
  );
}
