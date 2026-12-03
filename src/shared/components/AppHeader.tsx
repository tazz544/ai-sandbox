"use client";

import Link from "next/link";
import { ToggleGroup, ToggleGroupItem } from "@/shared/ui/toggle-group";
import { texts } from "@/shared/texts";
import { useTimeFormat, type TimeFormat } from "@/shared/timeFormat";
import { cn } from "@/shared/utils";

function LogoGlyph() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 5h18" />
      <path d="M12 5v3" />
      <path d="M5 12.5A5.5 4.5 0 0 1 15.5 11H17v3.5a2.5 2.5 0 0 1-2.5 2.5H8a3 3 0 0 1-3-3z" />
      <path d="M17 12h4.5" />
      <path d="M21.5 10v4" />
      <path d="M7 20.5h10" />
      <path d="M9 17v3.5M14 17v3.5" />
    </svg>
  );
}

const optionClassName =
  "min-h-9.5 rounded-md px-3 text-[13px] text-muted-foreground hover:bg-pressed aria-pressed:bg-pressed aria-pressed:text-foreground";

export function AppHeader() {
  const { timeFormat, setTimeFormat } = useTimeFormat();

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-border bg-field px-5 py-2.5">
      <Link
        href="/"
        className="mr-auto flex items-center gap-2.5 text-foreground hover:text-foreground"
      >
        <span className="grid size-9 place-items-center rounded-lg bg-primary-soft text-primary">
          <LogoGlyph />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-base font-bold tracking-wide">
            {texts.app.name}
          </span>
          <span className="text-xs text-muted-foreground">
            {texts.app.tagline}
          </span>
        </span>
      </Link>
      <ToggleGroup
        aria-label={texts.timeFormat.groupLabel}
        value={[timeFormat]}
        onValueChange={(value) => {
          // A pressed option cannot be un-pressed: the group always holds one format.
          const next = value[0] as TimeFormat | undefined;
          if (next !== undefined) {
            setTimeFormat(next);
          }
        }}
        spacing={0.5}
        className="rounded-lg border border-border-strong bg-background p-0.5"
      >
        <ToggleGroupItem value="local" className={optionClassName}>
          {texts.timeFormat.local}
        </ToggleGroupItem>
        <ToggleGroupItem
          value="utc"
          className={cn(optionClassName, "font-mono tabular-nums")}
        >
          {texts.timeFormat.utc}
        </ToggleGroupItem>
      </ToggleGroup>
    </header>
  );
}
