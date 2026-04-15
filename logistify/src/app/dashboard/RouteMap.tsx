"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

function isValidCoord(c: [number, number]): boolean {
  return (
    Array.isArray(c) &&
    c.length === 2 &&
    typeof c[0] === "number" &&
    typeof c[1] === "number" &&
    Number.isFinite(c[0]) &&
    Number.isFinite(c[1])
  );
}

function hasDistinctCoords(
  a: [number, number],
  b: [number, number],
): boolean {
  return a[0] !== b[0] || a[1] !== b[1];
}

/* ─── Generate curved path between two points ─── */
function getCurvedPoints(
  origin: [number, number],
  destination: [number, number],
  segments: number = 50,
): [number, number][] {
  const [lat1, lng1] = origin;
  const [lat2, lng2] = destination;

  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;
  const dist = Math.sqrt(dLat * dLat + dLng * dLng);

  // Same point or negligible distance — return a straight line
  if (dist < 1e-9) return [origin, destination];

  const midLat = (lat1 + lat2) / 2;
  const midLng = (lng1 + lng2) / 2;
  const offset = dist * 0.2;

  const controlLat = midLat + (dLng / dist) * offset;
  const controlLng = midLng - (dLat / dist) * offset;

  const points: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const lat =
      (1 - t) * (1 - t) * lat1 + 2 * (1 - t) * t * controlLat + t * t * lat2;
    const lng =
      (1 - t) * (1 - t) * lng1 + 2 * (1 - t) * t * controlLng + t * t * lng2;
    points.push([lat, lng]);
  }
  return points;
}

/* ─── RouteMap Component (vanilla Leaflet to avoid remount issues) ─── */
export default function RouteMap({
  origin,
  destination,
}: {
  origin: [number, number];
  destination: [number, number];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [valid, setValid] = useState(true);

  useEffect(() => {
    const originOk = isValidCoord(origin);
    const destOk = isValidCoord(destination);

    if (
      !originOk ||
      !destOk ||
      (!hasDistinctCoords(origin, destination) &&
        origin[0] === 0 &&
        origin[1] === 0)
    ) {
      setValid(false);
      return;
    }
    setValid(true);

    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      scrollWheelZoom: false,
      attributionControl: false,
      zoomControl: false,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    ).addTo(map);

    // Curved route line
    const curvedPath = getCurvedPoints(origin, destination);
    L.polyline(curvedPath, {
      color: "#F97316",
      weight: 2.5,
      opacity: 0.8,
      dashArray: "8 6",
    }).addTo(map);

    // Origin marker
    L.circleMarker(origin, {
      radius: 6,
      fillColor: "#F97316",
      fillOpacity: 1,
      color: "#FFFFFF",
      weight: 2.5,
    })
      .bindTooltip("Origin", {
        permanent: true,
        direction: "top",
        offset: [0, -8],
        className: "route-tooltip",
      })
      .addTo(map);

    // Destination marker
    L.circleMarker(destination, {
      radius: 6,
      fillColor: "#1E1B4B",
      fillOpacity: 1,
      color: "#FFFFFF",
      weight: 2.5,
    })
      .bindTooltip("Destination", {
        permanent: true,
        direction: "top",
        offset: [0, -8],
        className: "route-tooltip",
      })
      .addTo(map);

    // Fit bounds
    map.fitBounds([origin, destination], { padding: [40, 40] });

    mapRef.current = map;

    // Leaflet needs a size re-check once the container is fully laid out
    const timer = setTimeout(() => map.invalidateSize(), 200);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, [origin, destination]);

  if (!valid) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center text-white/40"
        style={{ minHeight: "300px" }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="mb-2 h-8 w-8"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l5.447 2.724A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
          />
        </svg>
        <span className="text-sm">Map unavailable</span>
      </div>
    );
  }

  return <div ref={containerRef} className="h-full w-full" style={{ minHeight: "300px" }} />;
}
