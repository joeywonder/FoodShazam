"use client";

import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { useEffect, useRef, useState } from "react";
import type { MapProps } from "./places-map";

/** Numbered markers need a map ID. Google's demo ID works while developing. */
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID";

let configured = false;

const pinClass = (selected: boolean) =>
  `flex size-9 items-center justify-center rounded-full border-2 border-white font-sans text-base font-bold shadow ${
    selected ? "scale-125 bg-plantain text-shito" : "bg-leaf text-white"
  }`;

type Pin = { element: HTMLElement; marker: google.maps.marker.AdvancedMarkerElement };

function paint({ element, marker }: Pin, selected: boolean) {
  element.className = pinClass(selected);
  marker.zIndex = selected ? 1 : null;
}

export function GoogleMap({
  apiKey,
  center,
  places,
  selectedId,
  onSelect,
}: MapProps & { apiKey: string }) {
  const container = useRef<HTMLDivElement>(null);
  const pins = useRef(new Map<string, Pin>());
  const select = useRef(onSelect);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);

  // `places` is rebuilt on each render, so depend on what it contains.
  const placesKey = JSON.stringify(places.map((p) => [p.id, p.number, p.name, p.location]));
  const { lat, lng, label } = center;

  useEffect(() => {
    let cancelled = false;
    const currentPins = pins.current;

    async function draw() {
      if (!configured) {
        setOptions({ key: apiKey, v: "weekly" });
        configured = true;
      }
      // Google calls this global when the key is wrong or blocked.
      (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () =>
        setFailed(true);

      const [{ Map: GMap }, { AdvancedMarkerElement }, { LatLngBounds }] = await Promise.all([
        importLibrary("maps"),
        importLibrary("marker"),
        importLibrary("core"),
      ]);
      if (cancelled || !container.current) return;

      const map = new GMap(container.current, {
        center: { lat, lng },
        zoom: 13,
        mapId: MAP_ID,
        mapTypeControl: false,
        streetViewControl: false,
        gestureHandling: "cooperative",
      });
      const bounds = new LatLngBounds({ lat, lng });

      const dot = document.createElement("div");
      dot.className = "size-5 translate-y-1/2 rounded-full border-4 border-white bg-palm shadow";
      new AdvancedMarkerElement({ map, position: { lat, lng }, content: dot, title: label });

      const list: [string, number, string, google.maps.LatLngLiteral][] = JSON.parse(placesKey);
      for (const [id, number, name, position] of list) {
        const element = document.createElement("div");
        element.className = pinClass(false);
        element.textContent = String(number);
        const marker = new AdvancedMarkerElement({
          map,
          position,
          content: element,
          title: `${number}, ${name}`,
          gmpClickable: true,
        });
        marker.addEventListener("gmp-click", () => select.current(id));
        currentPins.set(id, { element, marker });
        bounds.extend(position);
      }
      if (list.length > 0) map.fitBounds(bounds, 48);
    }

    draw().catch((err) => {
      console.error("Google map failed to load", err);
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
      currentPins.clear();
    };
  }, [apiKey, lat, lng, label, placesKey]);

  useEffect(() => {
    for (const [id, pin] of pins.current) paint(pin, id === selectedId);
  }, [selectedId]);

  if (failed) {
    return (
      <p className="rounded-2xl bg-steam p-5">The map didn’t load. The list still works.</p>
    );
  }
  return (
    <div
      ref={container}
      role="region"
      aria-label="Map of places"
      className="h-72 overflow-hidden rounded-2xl bg-steam lg:h-[32rem]"
    />
  );
}
