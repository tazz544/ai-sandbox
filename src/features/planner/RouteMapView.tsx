"use client";

import L from "leaflet";
import { useMemo } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  useMapEvents,
} from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import { useFormContext, useWatch } from "react-hook-form";
import { sampleRoute } from "@/domain/geometry/sampleRoute";
import type { RouteRequest } from "@/domain/types";
import { OSM_ATTRIBUTION, OSM_TILE_URL } from "@/infrastructure/map/osmTiles";
import { formatWaypointLabel } from "@/shared/format";
import { texts } from "@/shared/texts";
import "leaflet/dist/leaflet.css";

interface RouteMapViewProps {
  onRouteChange: () => void;
  mapPickTarget: "A" | "B" | null;
  onArmMap: (target: "A" | "B" | null) => void;
}

function pointSet(point: RouteRequest["from"]): boolean {
  return point.label.trim().length > 0;
}

function markerIcon(side: "A" | "B") {
  return L.divIcon({
    className: "heli-marker-icon",
    html: `<span class="heli-marker">${side}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function MapClickHandler({
  mapPickTarget,
  fromSet,
  toSet,
  onPick,
}: {
  mapPickTarget: "A" | "B" | null;
  fromSet: boolean;
  toSet: boolean;
  onPick: (side: "A" | "B", lat: number, lon: number) => void;
}) {
  useMapEvents({
    click(event) {
      let side: "A" | "B" | null = mapPickTarget;
      if (!side) {
        if (!fromSet) {
          side = "A";
        } else if (!toSet) {
          side = "B";
        }
      }
      if (!side) {
        return;
      }
      onPick(side, event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function MapInternals({
  onRouteChange,
  mapPickTarget,
  onArmMap,
}: RouteMapViewProps) {
  const { control, setValue } = useFormContext<RouteRequest>();
  const from = useWatch({ control, name: "from" });
  const to = useWatch({ control, name: "to" });
  const cruiseSpeedKt = useWatch({ control, name: "flight.cruiseSpeedKt" });

  const preview = useMemo(() => {
    if (!pointSet(from) || !pointSet(to)) {
      return [];
    }
    return sampleRoute(from, to, {
      departureTimeUtc: new Date().toISOString(),
      cruiseSpeedKt: cruiseSpeedKt || 100,
      cruiseAltitudeFtAgl: 1000,
    }).map((point) => [point.lat, point.lon] as LatLngExpression);
  }, [from, to, cruiseSpeedKt]);

  function setPoint(side: "A" | "B", lat: number, lon: number) {
    const field = side === "A" ? "from" : "to";
    setValue(
      field,
      { lat, lon, label: formatWaypointLabel(lat, lon) },
      { shouldValidate: true, shouldDirty: true },
    );
    onArmMap(null);
    onRouteChange();
  }

  return (
    <>
      <MapClickHandler
        mapPickTarget={mapPickTarget}
        fromSet={pointSet(from)}
        toSet={pointSet(to)}
        onPick={setPoint}
      />
      {pointSet(from) && (
        <Marker
          draggable
          position={[from.lat, from.lon]}
          icon={markerIcon("A")}
          title={texts.planner.pointStart}
          eventHandlers={{
            dragend: (event) => {
              const { lat, lng } = event.target.getLatLng();
              setPoint("A", lat, lng);
            },
          }}
        >
          {from.icao && (
            <Tooltip permanent direction="top" offset={[0, -18]}>
              {from.icao}
            </Tooltip>
          )}
        </Marker>
      )}
      {pointSet(to) && (
        <Marker
          draggable
          position={[to.lat, to.lon]}
          icon={markerIcon("B")}
          title={texts.planner.pointEnd}
          eventHandlers={{
            dragend: (event) => {
              const { lat, lng } = event.target.getLatLng();
              setPoint("B", lat, lng);
            },
          }}
        >
          {to.icao && (
            <Tooltip permanent direction="top" offset={[0, -18]}>
              {to.icao}
            </Tooltip>
          )}
        </Marker>
      )}
      {preview.length > 0 && (
        <>
          <Polyline
            positions={preview}
            pathOptions={{
              color: "#4da3ff",
              weight: 2,
              dashArray: "6 8",
            }}
          />
          {preview.map((position, index) => (
            <CircleMarker
              key={`preview-${index}`}
              center={position}
              radius={3}
              pathOptions={{
                color: "#4da3ff",
                fillColor: "#4da3ff",
                fillOpacity: 0.9,
              }}
            />
          ))}
        </>
      )}
    </>
  );
}

export function RouteMapView(props: RouteMapViewProps) {
  const { control } = useFormContext<RouteRequest>();
  const from = useWatch({ control, name: "from" });
  const to = useWatch({ control, name: "to" });
  const hasRoute = pointSet(from) && pointSet(to);

  const center: LatLngExpression = hasRoute
    ? [(from.lat + to.lat) / 2, (from.lon + to.lon) / 2]
    : [51.1, 16.88];

  return (
    <div className="relative h-full min-h-[360px] w-full">
      {!hasRoute && (
        <div className="pointer-events-none absolute inset-x-6 top-6 z-[1000] rounded-xl border border-border bg-panel/95 p-4 text-sm shadow-lg">
          <p className="font-medium">{texts.planner.mapEmptyTitle}</p>
          <p className="text-muted-foreground">{texts.planner.mapEmptyBody}</p>
        </div>
      )}
      {hasRoute && (
        <p className="absolute bottom-20 left-1/2 z-[1000] max-w-md -translate-x-1/2 rounded-lg border border-border bg-panel/90 px-3 py-2 text-center text-xs text-muted-foreground">
          {texts.planner.mapDragHint}
        </p>
      )}
      <MapContainer
        center={center}
        zoom={hasRoute ? 8 : 7}
        scrollWheelZoom
        className="h-full min-h-[360px] w-full"
      >
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
        <MapInternals {...props} />
      </MapContainer>
      <div
        className="absolute bottom-2 right-2 z-[1000] rounded bg-panel/80 px-2 py-1 text-[10px] text-muted-foreground [&_a]:text-link"
        dangerouslySetInnerHTML={{ __html: OSM_ATTRIBUTION }}
      />
    </div>
  );
}
