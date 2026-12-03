/** Look of the planner controls on board 1: the shadcn/ui parts restyled with theme variables only. */

export const fieldLabelClass =
  "text-xs font-medium tracking-[0.02em] text-label";

export const fieldHintClass = "text-xs text-muted-foreground";

/** The box of a field: height, radius, border and fill of the boards. */
export const fieldBoxClass =
  "rounded-[10px] border border-border-strong bg-field text-[15px]";

/** A text input that fills a whole field box. */
export const fieldInputClass = `h-[52px] px-3 md:text-[15px] dark:bg-field ${fieldBoxClass}`;

export const fieldLegendClass =
  "mb-3 text-[11px] font-semibold tracking-[0.1em] text-label uppercase";
