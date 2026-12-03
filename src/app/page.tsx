import { Suspense } from "react";
import { PlannerShell } from "@/features/planner/PlannerShell";

/** The empty panel and map backdrop in the theme colours, shown until the planner renders in the browser. */
function PlannerFallback() {
  return (
    <main className="flex flex-1 flex-col-reverse lg:flex-row">
      <aside className="bg-panel p-6 lg:w-[400px] lg:shrink-0 lg:border-r lg:border-border" />
      <section className="h-[40vh] min-h-[280px] min-w-0 bg-map-backdrop lg:h-auto lg:min-h-[520px] lg:flex-1" />
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<PlannerFallback />}>
      <PlannerShell />
    </Suspense>
  );
}
