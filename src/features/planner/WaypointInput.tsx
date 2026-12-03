"use client";

import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Crosshair } from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import type { RouteRequest, Waypoint } from "@/domain/types";
import { looksLikeCoordinates, parseCoordinates } from "@/shared/coordinates";
import { formatCoordinates } from "@/shared/format";
import { texts } from "@/shared/texts";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { placesQueryOptions } from "@/features/planner/queries";
import { cn } from "@/shared/utils";

interface WaypointInputProps {
  side: "A" | "B";
  label: string;
  mapPickTarget: "A" | "B" | null;
  onArmMap: (target: "A" | "B" | null) => void;
}

export function WaypointInput({
  side,
  label,
  mapPickTarget,
  onArmMap,
}: WaypointInputProps) {
  const { control, setValue } = useFormContext<RouteRequest>();
  const fieldName = side === "A" ? "from" : "to";
  const [phrase, setPhrase] = useState("");
  const deferredPhrase = useDeferredValue(phrase);
  const searchEnabled = !looksLikeCoordinates(deferredPhrase.trim());
  const placesQuery = useQuery(
    placesQueryOptions(deferredPhrase.trim(), searchEnabled),
  );

  function applyWaypoint(waypoint: Waypoint) {
    setValue(fieldName, waypoint, { shouldValidate: true, shouldDirty: true });
    setPhrase(waypoint.label);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={`waypoint-${side}`}
        className="text-xs font-medium text-label"
      >
        {label}
      </label>
      <WaypointFieldBody
        side={side}
        mapPickTarget={mapPickTarget}
        onArmMap={onArmMap}
        phrase={phrase}
        setPhrase={setPhrase}
        onApplyWaypoint={applyWaypoint}
        onParseCoordinates={(value) => {
          const parsed = parseCoordinates(value);
          if (parsed) {
            applyWaypoint(parsed);
            return true;
          }
          return false;
        }}
        places={placesQuery.data ?? []}
        searchEnabled={searchEnabled}
        control={control}
        fieldName={fieldName}
      />
    </div>
  );
}

function WaypointFieldBody({
  side,
  mapPickTarget,
  onArmMap,
  phrase,
  setPhrase,
  onApplyWaypoint,
  onParseCoordinates,
  places,
  searchEnabled,
  control,
  fieldName,
}: {
  side: "A" | "B";
  mapPickTarget: "A" | "B" | null;
  onArmMap: (target: "A" | "B" | null) => void;
  phrase: string;
  setPhrase: (value: string) => void;
  onApplyWaypoint: (waypoint: Waypoint) => void;
  onParseCoordinates: (value: string) => boolean;
  places: Waypoint[];
  searchEnabled: boolean;
  control: ReturnType<typeof useFormContext<RouteRequest>>["control"];
  fieldName: "from" | "to";
}) {
  const armed = mapPickTarget === side;
  const mapLabel = side === "A" ? texts.planner.useMapA : texts.planner.useMapB;

  return (
    <Controller
      name={fieldName}
      control={control}
      render={({ field, fieldState }) => (
        <div className="flex flex-col gap-1">
          <div
            className={cn(
              "flex min-h-[60px] items-center gap-2 rounded-[10px] border bg-field px-3 py-1.5",
              fieldState.error ? "border-error-border" : "border-border-strong",
            )}
          >
            <span
              aria-hidden
              className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-[13px] font-bold text-background"
            >
              {side}
            </span>
            <div className="min-w-0 flex-1">
              <Input
                id={`waypoint-${side}`}
                value={phrase}
                onChange={(event) => setPhrase(event.target.value)}
                onBlur={() => {
                  if (onParseCoordinates(phrase)) {
                    return;
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && onParseCoordinates(phrase)) {
                    event.preventDefault();
                  }
                }}
                className="border-0 bg-transparent px-0 text-[15px] font-medium shadow-none focus-visible:ring-0"
                aria-invalid={fieldState.error ? true : undefined}
                aria-describedby={
                  fieldState.error ? `waypoint-${side}-error` : undefined
                }
              />
              {field.value.label && (
                <p className="font-mono text-xs tabular-nums text-muted-foreground">
                  {formatCoordinates(field.value.lat, field.value.lon)}
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={mapLabel}
              title={texts.planner.useMap}
              className={cn(
                "size-11 shrink-0",
                armed && "bg-primary-soft text-primary",
              )}
              onClick={() => onArmMap(armed ? null : side)}
            >
              <Crosshair className="size-5" />
            </Button>
          </div>
          {places.length > 0 && searchEnabled && phrase.length >= 2 && (
            <ul className="flex flex-col gap-0.5 rounded-lg border border-border bg-panel p-1">
              {places.map((place) => (
                <li key={`${place.lat}:${place.lon}:${place.label}`}>
                  <button
                    type="button"
                    className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-pressed"
                    onClick={() => onApplyWaypoint(place)}
                  >
                    {place.label}
                    {place.icao ? ` (${place.icao})` : ""}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {fieldState.error && (
            <p
              id={`waypoint-${side}-error`}
              role="alert"
              className="text-sm text-error-text"
            >
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}
