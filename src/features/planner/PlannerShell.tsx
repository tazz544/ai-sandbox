"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { use, useState } from "react";
import { browser } from "react-dom";
import { FormProvider, useForm, type DefaultValues } from "react-hook-form";
import { builtInProfiles } from "@/domain/profiles";
import { routeRequestSchema } from "@/domain/schemas";
import type { RouteRequest } from "@/domain/types";
import { AssessmentError } from "@/features/planner/AssessmentError";
import { AssessmentLoading } from "@/features/planner/AssessmentLoading";
import { PlannerForm } from "@/features/planner/PlannerForm";
import { ResultPanel } from "@/features/result/ResultPanel";
import { RouteMap } from "@/features/planner/RouteMap";
import { assessmentQueryOptions } from "@/features/planner/queries";
import { texts } from "@/shared/texts";

const defaultValues: DefaultValues<RouteRequest> = {
  from: { lat: 0, lon: 0, label: "" },
  to: { lat: 0, lon: 0, label: "" },
  flight: {
    departureTimeUtc: new Date().toISOString(),
    cruiseSpeedKt: 100,
    cruiseAltitudeFtAgl: 1000,
  },
  profileId: builtInProfiles[0].id,
};

export function PlannerShell() {
  use(browser("Planner needs the browser clock and time zone."));

  const searchParams = useSearchParams();
  const scenario = searchParams.get("scenario");

  const methods = useForm<RouteRequest>({
    resolver: zodResolver(routeRequestSchema),
    defaultValues,
    mode: "onSubmit",
  });

  const [submittedRequest, setSubmittedRequest] = useState<RouteRequest | null>(
    null,
  );
  const [mapPickTarget, setMapPickTarget] = useState<"A" | "B" | null>(null);
  const [editingForm, setEditingForm] = useState(false);

  const assessmentQuery = useQuery(
    assessmentQueryOptions(submittedRequest, scenario),
  );

  const clearSubmitted = () => {
    setSubmittedRequest(null);
  };

  const onSubmitted = methods.handleSubmit((request) => {
    setSubmittedRequest(request);
    setEditingForm(false);
  });

  const showResult =
    submittedRequest &&
    assessmentQuery.isSuccess &&
    assessmentQuery.data &&
    !editingForm;

  const panel = (() => {
    if (showResult && assessmentQuery.data) {
      return (
        <ResultPanel
          assessment={assessmentQuery.data}
          onEditRoute={() => {
            setEditingForm(true);
          }}
        />
      );
    }
    if (
      submittedRequest &&
      !assessmentQuery.isSuccess &&
      assessmentQuery.isFetching
    ) {
      return <AssessmentLoading request={submittedRequest} />;
    }
    if (submittedRequest && assessmentQuery.isError) {
      return (
        <AssessmentError
          error={assessmentQuery.error}
          onRetry={() => void assessmentQuery.refetch()}
          onBackToForm={clearSubmitted}
        />
      );
    }
    return (
      <PlannerForm
        onSubmit={onSubmitted}
        onRouteChange={clearSubmitted}
        mapPickTarget={mapPickTarget}
        onArmMap={setMapPickTarget}
      />
    );
  })();

  return (
    <FormProvider {...methods}>
      <main className="flex min-h-0 flex-1 flex-col-reverse lg:flex-row">
        <aside
          aria-label={
            showResult ? texts.result.panelLabel : texts.planner.formLabel
          }
          className="flex min-h-[320px] flex-col gap-6 border-border bg-panel p-6 lg:w-[400px] lg:shrink-0 lg:border-r"
        >
          {panel}
        </aside>
        <RouteMap
          onRouteChange={clearSubmitted}
          mapPickTarget={mapPickTarget}
          onArmMap={setMapPickTarget}
        />
      </main>
    </FormProvider>
  );
}
