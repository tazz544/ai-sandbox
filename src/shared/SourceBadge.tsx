"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import { texts } from "@/shared/texts";
import { cn } from "@/shared/utils";

export type SourceBadgeVariant =
  "MODEL" | "METAR" | "TAF" | "ESTIMATED" | "NONE";

const variantClass: Record<SourceBadgeVariant, string> = {
  MODEL:
    "text-[var(--source-model-text)] bg-[var(--source-model-surface)] border-transparent",
  METAR:
    "text-[var(--source-station-text)] bg-[var(--source-station-surface)] border-transparent",
  TAF: "text-[var(--source-station-text)] bg-[var(--source-station-surface)] border-transparent",
  ESTIMATED:
    "text-[var(--source-estimated-text)] bg-transparent border border-dashed border-[var(--source-estimated-border)]",
  NONE: "text-[var(--source-none-text)] bg-[var(--source-none-surface)] border-transparent",
};

type SourceBadgeProps = {
  variant: SourceBadgeVariant;
  description?: string;
  className?: string;
};

export function SourceBadge({
  variant,
  description,
  className,
}: SourceBadgeProps) {
  const label = texts.sourceBadge[variant];
  const badge = (
    <span
      className={cn(
        "inline-flex items-center rounded-[5px] border px-[7px] py-px font-mono text-[11px] font-semibold tracking-wide",
        variantClass[variant],
        className,
      )}
    >
      {label}
    </span>
  );

  if (!description) {
    return badge;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger className="inline-flex border-0 bg-transparent p-0">
          {badge}
        </TooltipTrigger>
        <TooltipContent>{description}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
