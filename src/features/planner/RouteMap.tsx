"use client";

import dynamic from "next/dynamic";

const RouteMapView = dynamic(
  () =>
    import("@/features/planner/RouteMapView").then((mod) => mod.RouteMapView),
  { ssr: false, loading: () => <MapPlaceholder /> },
);

interface RouteMapProps {
  onRouteChange: () => void;
  mapPickTarget: "A" | "B" | null;
  onArmMap: (target: "A" | "B" | null) => void;
}

function MapPlaceholder() {
  return (
    <section
      className="min-h-[360px] flex-[1.4] basis-[480px] bg-map-backdrop"
      aria-hidden
    />
  );
}

export function RouteMap(props: RouteMapProps) {
  return (
    <section
      aria-label="Mapa trasy"
      className="relative h-[40vh] min-h-[280px] min-w-0 flex-1 overflow-hidden bg-map-backdrop lg:h-auto lg:min-h-[520px]"
    >
      <RouteMapView {...props} />
    </section>
  );
}
