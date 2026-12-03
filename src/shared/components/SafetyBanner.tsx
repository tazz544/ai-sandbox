import { InfoIcon } from "lucide-react";
import { texts } from "@/shared/texts";

/** The disclaimer of PROJECT-SPEC.md §1, visible in every state of the app (R1). */
export function SafetyBanner() {
  return (
    <div
      role="note"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-banner-border bg-banner px-5 py-2 text-[13px] text-banner-foreground"
    >
      <span className="flex text-banner-icon">
        <InfoIcon aria-hidden="true" className="size-4" />
      </span>
      <span>
        <strong className="font-semibold text-banner-strong">
          {texts.safetyBanner.lead}
        </strong>{" "}
        {texts.safetyBanner.body}
      </span>
      <span className="ml-auto rounded-sm border border-banner-chip-border px-2 py-0.5 text-xs text-banner-foreground">
        {texts.safetyBanner.thresholdsMark}
      </span>
    </div>
  );
}
