"use client";

import { useEffect, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { DEPARTURE_MAX_AHEAD_H } from "@/domain/schemas";
import type { RouteRequest } from "@/domain/types";
import { formatDateTimeLocal } from "@/shared/format";
import { useTimeFormat } from "@/shared/timeFormat";
import { texts } from "@/shared/texts";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { cn } from "@/shared/utils";

type DepartureMode = "now" | "scheduled";

export function DepartureTimeField() {
  const { control, setValue, formState } = useFormContext<RouteRequest>();
  const { timeFormat: timeFormatMode } = useTimeFormat();
  const [departureMode, setDepartureMode] = useState<DepartureMode>("now");
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  useEffect(() => {
    if (departureMode === "now") {
      setValue("flight.departureTimeUtc", new Date().toISOString(), {
        shouldValidate: false,
      });
    }
  }, [departureMode, setValue]);

  const departureError = formState.errors.flight?.departureTimeUtc?.message;

  return (
    <div className="flex flex-col gap-2">
      <Label className="text-xs font-medium tracking-wide text-label">
        {texts.planner.departureLegend}
      </Label>
      <div
        role="group"
        aria-label={texts.planner.departureLegend}
        className="flex gap-0.5 rounded-[10px] border border-border-strong bg-field p-0.5"
      >
        {(["now", "scheduled"] as const).map((option) => (
          <Button
            key={option}
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={departureMode === option}
            className={cn(
              "min-h-[38px] flex-1 rounded-[7px] border-0",
              departureMode === option
                ? "bg-pressed text-foreground"
                : "text-muted-foreground",
            )}
            onClick={() => setDepartureMode(option)}
          >
            {option === "now"
              ? texts.planner.departureNow
              : texts.planner.departureScheduled}
          </Button>
        ))}
      </div>
      <Controller
        name="flight.departureTimeUtc"
        control={control}
        render={({ field }) => {
          const primary = formatDateTimeLocal(
            field.value,
            timeZone,
            timeFormatMode === "utc" ? "utc" : "local",
          );
          const secondary = formatDateTimeLocal(
            field.value,
            timeZone,
            timeFormatMode === "utc" ? "local" : "utc",
          );
          return (
            <div className="flex flex-col gap-1">
              <div className="flex items-baseline gap-2 font-mono text-sm tabular-nums">
                <span>{primary}</span>
                <span className="text-xs text-muted-foreground">
                  {secondary}
                </span>
              </div>
              {departureMode === "scheduled" && (
                <Input
                  type="datetime-local"
                  className="font-mono"
                  value={field.value.slice(0, 16)}
                  onChange={(event) => {
                    const next = new Date(event.target.value);
                    field.onChange(next.toISOString());
                  }}
                  aria-invalid={departureError ? true : undefined}
                />
              )}
            </div>
          );
        }}
      />
      <p className="text-xs text-muted-foreground">
        {texts.planner.departureHint(DEPARTURE_MAX_AHEAD_H)}
      </p>
      {departureError && (
        <p role="alert" className="text-sm text-error-text">
          {String(departureError)}
        </p>
      )}
    </div>
  );
}
