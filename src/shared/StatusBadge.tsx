import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { Status } from "@/domain/types";
import { texts } from "@/shared/texts";
import { cn } from "@/shared/utils";

const statusMeta: Record<
  Status,
  {
    Icon: LucideIcon;
    labelClass: string;
    iconClass: string;
    surfaceClass: string;
  }
> = {
  GO: {
    Icon: CheckCircle2,
    labelClass: "text-[var(--status-go-emphasis)]",
    iconClass: "text-status-go",
    surfaceClass: "bg-[var(--status-go-surface)]",
  },
  MARGINAL: {
    Icon: AlertTriangle,
    labelClass: "text-[var(--status-marginal-emphasis)]",
    iconClass: "text-status-marginal",
    surfaceClass: "bg-[var(--status-marginal-surface)]",
  },
  NO_GO: {
    Icon: XCircle,
    labelClass: "text-[var(--status-no-go-emphasis)]",
    iconClass: "text-status-no-go",
    surfaceClass: "bg-[var(--status-no-go-surface)]",
  },
  UNKNOWN: {
    Icon: HelpCircle,
    labelClass: "text-[var(--status-unknown-emphasis)]",
    iconClass: "text-status-unknown",
    surfaceClass: "bg-[var(--status-unknown-surface)]",
  },
};

export function StatusIcon({
  status,
  className,
  size = 20,
}: {
  status: Status;
  className?: string;
  size?: number;
}) {
  const { Icon, iconClass } = statusMeta[status];
  const label = texts.status[status];
  return (
    <span
      role="img"
      aria-label={label}
      className={cn("inline-flex shrink-0", iconClass, className)}
    >
      <Icon size={size} strokeWidth={2.2} aria-hidden />
    </span>
  );
}

type StatusBadgeProps = {
  status: Status;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
};

export function StatusBadge({
  status,
  showLabel = true,
  size = "md",
  className,
}: StatusBadgeProps) {
  const { Icon, labelClass, iconClass, surfaceClass } = statusMeta[status];
  const label = texts.status[status];

  const iconBox =
    size === "lg"
      ? "size-11 rounded-[11px]"
      : size === "sm"
        ? "size-7 rounded-md"
        : "size-8 rounded-lg";

  const labelSize =
    size === "lg"
      ? "text-2xl font-bold"
      : size === "sm"
        ? "text-xs"
        : "text-sm font-semibold";

  const iconSize = size === "lg" ? 26 : size === "sm" ? 16 : 20;

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "grid place-items-center",
          iconBox,
          surfaceClass,
          iconClass,
        )}
        aria-hidden={showLabel}
      >
        <Icon size={iconSize} strokeWidth={2.2} />
      </span>
      {showLabel ? (
        <span className={cn(labelSize, "leading-tight", labelClass)}>
          {label}
        </span>
      ) : null}
    </span>
  );
}
