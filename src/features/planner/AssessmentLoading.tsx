import { Loader2 } from "lucide-react";
import { greatCircle } from "@/domain/geometry/greatCircle";
import { sampleRoute } from "@/domain/geometry/sampleRoute";
import type { RouteRequest } from "@/domain/types";
import { texts } from "@/shared/texts";
import { Skeleton } from "@/shared/ui/skeleton";

interface AssessmentLoadingProps {
  request: RouteRequest;
}

export function AssessmentLoading({ request }: AssessmentLoadingProps) {
  const summary = greatCircle(
    request.from,
    request.to,
    request.flight.cruiseSpeedKt,
  );
  const points = sampleRoute(request.from, request.to, request.flight);

  return (
    <div className="flex flex-col gap-3">
      <div aria-live="polite" className="flex items-center gap-2.5">
        <Loader2 className="size-5 animate-spin text-primary" aria-hidden />
        <span className="font-semibold">
          {texts.planner.loadingTitle(points.length)}
        </span>
      </div>
      <ul className="flex flex-col gap-1.5 text-[13px]">
        <li>
          {texts.planner.loadingStepRoute(summary.distanceKm, points.length)}
        </li>
        <li>{texts.planner.loadingStepModel}</li>
        <li className="text-muted-foreground">
          {texts.planner.loadingStepMetar}
        </li>
      </ul>
      <div className="flex flex-col gap-2.5 rounded-xl border border-border p-3.5">
        <Skeleton className="h-11 w-11 rounded-[11px] bg-skeleton" />
        <Skeleton className="h-2.5 w-1/2 rounded bg-skeleton" />
        <Skeleton className="h-4 w-4/5 rounded bg-skeleton" />
        <div className="flex gap-1">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton
              key={index}
              className="h-2.5 flex-1 rounded-sm bg-skeleton"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
