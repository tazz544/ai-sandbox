"use client";

import { ArrowDownUp } from "lucide-react";
import { useMemo } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { sampleRoute } from "@/domain/geometry/sampleRoute";
import { builtInProfiles } from "@/domain/profiles";
import {
  CRUISE_ALTITUDE_MAX_FT,
  CRUISE_ALTITUDE_MIN_FT,
  CRUISE_SPEED_MAX_KT,
  CRUISE_SPEED_MIN_KT,
  STATION_RADIUS_DEFAULT_KM,
} from "@/domain/schemas";
import type { RouteRequest } from "@/domain/types";
import { DepartureTimeField } from "@/features/planner/DepartureTimeField";
import { RouteSummary } from "@/features/planner/RouteSummary";
import { WaypointInput } from "@/features/planner/WaypointInput";
import { texts } from "@/shared/texts";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

interface PlannerFormProps {
  onSubmit: (event?: React.BaseSyntheticEvent) => void;
  onRouteChange: () => void;
  mapPickTarget: "A" | "B" | null;
  onArmMap: (target: "A" | "B" | null) => void;
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p role="alert" className="text-sm text-error-text">
      {message}
    </p>
  );
}

export function PlannerForm({
  onSubmit,
  onRouteChange,
  mapPickTarget,
  onArmMap,
}: PlannerFormProps) {
  const {
    register,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useFormContext<RouteRequest>();

  const from = useWatch({ control, name: "from" });
  const to = useWatch({ control, name: "to" });
  const cruiseSpeedKt = useWatch({ control, name: "flight.cruiseSpeedKt" });
  const profileId = useWatch({ control, name: "profileId" });

  const pointCount = useMemo(() => {
    if (!from.label?.trim() || !to.label?.trim()) {
      return 0;
    }
    return sampleRoute(from, to, {
      departureTimeUtc: new Date().toISOString(),
      cruiseSpeedKt: cruiseSpeedKt || 100,
      cruiseAltitudeFtAgl: 1000,
    }).length;
  }, [from, to, cruiseSpeedKt]);

  const routeTooLong =
    typeof errors.root?.message === "string"
      ? errors.root.message
      : typeof errors.to?.message === "string" &&
          errors.to.message.includes("Maksymalny zasięg")
        ? errors.to.message
        : null;

  function swapPoints() {
    const current = getValues();
    setValue("from", current.to, { shouldValidate: true, shouldDirty: true });
    setValue("to", current.from, { shouldValidate: true, shouldDirty: true });
    onRouteChange();
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate>
      <PlannerIntro />
      <fieldset className="flex flex-col gap-4 border-0 p-0">
        <legend className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-label">
          {texts.planner.routeLegend}
        </legend>
        <WaypointInput
          side="A"
          label={texts.planner.pointStart}
          mapPickTarget={mapPickTarget}
          onArmMap={onArmMap}
        />
        <SwapRow onSwap={swapPoints} />
        <WaypointInput
          side="B"
          label={texts.planner.pointEnd}
          mapPickTarget={mapPickTarget}
          onArmMap={(target) => {
            onArmMap(target);
            onRouteChange();
          }}
        />
        <FieldError
          message={errors.from?.label?.message as string | undefined}
        />
        <FieldError
          message={
            routeTooLong
              ? undefined
              : ((errors.to?.message as string | undefined) ??
                (errors.to?.label?.message as string | undefined))
          }
        />
        {routeTooLong && (
          <Alert
            variant="destructive"
            className="border-error-border bg-error-surface"
          >
            <AlertDescription className="text-error-text">
              {routeTooLong}
            </AlertDescription>
          </Alert>
        )}
        <RouteSummary />
      </fieldset>

      <fieldset className="flex flex-col gap-4 border-0 p-0">
        <legend className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-label">
          {texts.planner.flightLegend}
        </legend>
        <DepartureTimeField />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cruise-speed">{texts.planner.cruiseSpeed}</Label>
            <Input
              id="cruise-speed"
              type="number"
              inputMode="numeric"
              className="font-mono tabular-nums"
              aria-invalid={errors.flight?.cruiseSpeedKt ? true : undefined}
              {...register("flight.cruiseSpeedKt", { valueAsNumber: true })}
            />
            <span className="text-xs text-muted-foreground">
              {texts.planner.cruiseSpeedUnit} ·{" "}
              {texts.planner.cruiseSpeedHint(
                CRUISE_SPEED_MIN_KT,
                CRUISE_SPEED_MAX_KT,
              )}
            </span>
            <FieldError
              message={errors.flight?.cruiseSpeedKt?.message as string}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cruise-altitude">
              {texts.planner.cruiseAltitude}
            </Label>
            <Input
              id="cruise-altitude"
              type="number"
              inputMode="numeric"
              className="font-mono tabular-nums"
              aria-invalid={
                errors.flight?.cruiseAltitudeFtAgl ? true : undefined
              }
              {...register("flight.cruiseAltitudeFtAgl", {
                valueAsNumber: true,
              })}
            />
            <span className="text-xs text-muted-foreground">
              {texts.planner.cruiseAltitudeUnit} ·{" "}
              {texts.planner.cruiseAltitudeHint(
                CRUISE_ALTITUDE_MIN_FT,
                CRUISE_ALTITUDE_MAX_FT,
              )}
            </span>
            <FieldError
              message={errors.flight?.cruiseAltitudeFtAgl?.message as string}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="profile">{texts.planner.profile}</Label>
          <Select
            value={profileId}
            onValueChange={(value) => {
              if (value) {
                setValue("profileId", value, { shouldValidate: true });
              }
            }}
          >
            <SelectTrigger id="profile" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {builtInProfiles.map((profile) => (
                <SelectItem key={profile.id} value={profile.id}>
                  {profile.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {texts.planner.profileHint}
          </p>
          <FieldError message={errors.profileId?.message as string} />
        </div>
      </fieldset>

      <SubmitSection pointCount={pointCount} />
    </form>
  );
}

function PlannerIntro() {
  return (
    <div>
      <h1 className="text-[22px] font-semibold leading-tight">
        {texts.planner.heading}
      </h1>
      <p className="mt-1.5 text-muted-foreground">{texts.planner.intro}</p>
    </div>
  );
}

function SwapRow({ onSwap }: { onSwap: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-px flex-1 bg-border" />
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="rounded-full border-border-strong px-3 text-[13px]"
        onClick={onSwap}
      >
        <ArrowDownUp className="size-4" aria-hidden />
        {texts.planner.swapPoints}
      </Button>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}

function SubmitSection({ pointCount }: { pointCount: number }) {
  const count = pointCount > 0 ? pointCount : 11;
  const hint = texts.planner.submitHint(count, 10, STATION_RADIUS_DEFAULT_KM);
  return (
    <div className="flex flex-col gap-2">
      <Button type="submit" size="lg" className="min-h-12 w-full font-semibold">
        {texts.planner.submit}
      </Button>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
