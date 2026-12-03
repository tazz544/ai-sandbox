import { CloudOff, RotateCcw } from "lucide-react";
import { ApiError } from "@/features/planner/api";
import { texts } from "@/shared/texts";
import { Button } from "@/shared/ui/button";

interface AssessmentErrorProps {
  error: unknown;
  onRetry: () => void;
  onBackToForm: () => void;
}

function errorCodeLine(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.code} · ${error.status}`;
  }
  return "ERROR";
}

export function AssessmentError({
  error,
  onRetry,
  onBackToForm,
}: AssessmentErrorProps) {
  return (
    <div className="my-auto flex flex-col items-start gap-3">
      <span className="grid size-12 place-items-center rounded-xl bg-neutral-soft text-foreground-soft">
        <CloudOff className="size-[26px]" aria-hidden />
      </span>
      <div>
        <div className="text-[17px] font-semibold">
          {texts.planner.errorTitle}
        </div>
        <p className="mt-1 text-[13px] text-muted-foreground">
          {texts.planner.errorBody}
        </p>
      </div>
      <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
        {errorCodeLine(error)}
      </span>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onRetry} className="min-h-11">
          <RotateCcw className="size-4" aria-hidden />
          {texts.planner.errorRetry}
        </Button>
        <Button type="button" variant="outline" onClick={onBackToForm}>
          {texts.planner.errorBackToForm}
        </Button>
      </div>
    </div>
  );
}
