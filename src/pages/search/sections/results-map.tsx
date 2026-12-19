import * as React from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatCost } from "@/lib/availability";
import { addOneMapTiles, MAP_MAX_ZOOM, MAP_MIN_ZOOM, SG_BOUNDS } from "@/lib/oneMap";
import { lotState, lotText, type Result } from "../lib";

/** Marker pill classes per state. Tailwind scans these strings. */
const PILL: Record<string, string> = {
  plenty: "bg-ploy-accent-primary text-ploy-text-on-accent-primary",
  few: "bg-ploy-accent-tertiary text-ploy-text-primary",
  full: "bg-ploy-neutral-primary-s4 text-ploy-text-secondary",
  unknown: "bg-ploy-neutral-primary-s0 text-ploy-text-primary",
};

function pillHtml(r: Result, selected: boolean) {
  // No rate for this stay: a quiet dot, so priced carparks stay readable.
  if (r.cost == null && !selected) {
    return '<span class="block size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ploy-neutral-primary-s0 bg-ploy-text-secondary"></span>';
  }
  const label = r.cost == null ? "–" : formatCost(r.cost);
  const tone = selected ? "bg-ploy-background-inverse text-ploy-text-inverse scale-110" : PILL[lotState(r.lots)];
  return `<span class="wtp-pin inline-flex -translate-x-1/2 -translate-y-full items-center whitespace-nowrap rounded-full border-2 border-ploy-neutral-primary-s0 px-2.5 py-1 font-sans text-xs font-bold shadow-[0_6px_16px_-6px_var(--ploy-shadow-color)] transition-transform ${tone}">${label}</span>`;
}

export type MapPlace = { label: string; lat: number; lng: number };

/**
 * Leaflet map on OneMap grey tiles. Each carpark is a price pill coloured by live lot state (mint free, amber few, grey full, white no count); the selected or hovered one turns ink. A destination pin marks the search point. Clicking a pill calls onSelect.
 */
export function ResultsMap({
  destination,
  results,
  selectedId,
  onSelect,
}: {
  /** The searched place; null when a carpark is shown on its own. */
  destination: MapPlace | null;
  results: Result[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const el = React.useRef<HTMLDivElement>(null);
  const map = React.useRef<L.Map | null>(null);
  const layer = React.useRef<L.LayerGroup | null>(null);
  const [ready, setReady] = React.useState(false);

  // Create the map once.
  React.useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, {
      zoomControl: false,
      attributionControl: true,
      minZoom: MAP_MIN_ZOOM,
      maxZoom: MAP_MAX_ZOOM,
      maxBounds: SG_BOUNDS,
      maxBoundsViscosity: 1,
    });
    L.control.zoom({ position: "bottomright" }).addTo(m);
    addOneMapTiles(m);
    m.setView([1.3521, 103.8198], 12);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    setReady(true);
    return () => {
      m.remove();
      map.current = null;
      layer.current = null;
    };
  }, []);

  // Keep tiles correct when the container is shown or resized (mobile map view).
  React.useEffect(() => {
    if (!ready || !el.current) return;
    const ro = new ResizeObserver(() => map.current?.invalidateSize());
    ro.observe(el.current);
    return () => ro.disconnect();
  }, [ready]);

  // Fit to the destination and nearby results when the search changes.
  const fitKey = `${destination?.lat ?? ""},${destination?.lng ?? ""},${results.length}`;
  React.useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    const near = results.filter((r) => !destination || r.walk <= 10).slice(0, 25);
    const pts: [number, number][] = near.map((r) => [r.lat, r.lng]);
    if (destination) pts.unshift([destination.lat, destination.lng]);
    if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { padding: [48, 48], maxZoom: 17 });
    else if (pts.length === 1) m.setView(pts[0], 16);
    // Refit only when the place or the number of results changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, fitKey]);

  // Redraw markers.
  React.useEffect(() => {
    const group = layer.current;
    if (!ready || !group) return;
    group.clearLayers();
    if (destination) {
      L.marker([destination.lat, destination.lng], {
        icon: L.divIcon({
          className: "",
          html: '<span class="block size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-ploy-neutral-primary-s0 bg-ploy-background-inverse shadow-[0_0_0_6px_var(--ploy-accent-primary)]"></span>',
          iconSize: [0, 0],
        }),
        interactive: false,
        keyboard: false,
        zIndexOffset: 1000,
      })
        .bindTooltip(destination.label, { direction: "top", offset: [0, -12] })
        .addTo(group);
    }
    for (const r of results) {
      const selected = r.id === selectedId;
      const price = r.cost != null ? `, ${formatCost(r.cost)}` : "";
      L.marker([r.lat, r.lng], {
        icon: L.divIcon({ className: "", html: pillHtml(r, selected), iconSize: [0, 0] }),
        title: `${r.name}${price}, ${lotText(r.lots)}`,
        alt: r.name,
        zIndexOffset: selected ? 900 : r.cost == null ? 0 : 100,
        riseOnHover: true,
      })
        .on("click", () => onSelect(r.id))
        .addTo(group);
    }
  }, [ready, results, selectedId, destination, onSelect]);

  // Pan to a selected carpark when it's off screen.
  React.useEffect(() => {
    const m = map.current;
    const r = results.find((x) => x.id === selectedId);
    if (!ready || !m || !r) return;
    if (!m.getBounds().pad(-0.1).contains([r.lat, r.lng])) m.panTo([r.lat, r.lng]);
  }, [ready, selectedId, results]);

  return <div ref={el} className="results-map h-full w-full bg-ploy-neutral-primary-s3" aria-label="Map of carparks" role="region" />;
}
