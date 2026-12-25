import type { PlacesResponse } from "@/lib/schema/api";
import type { PlaceWithDistance } from "@/lib/schema/place";

export type NumberedPlace = PlaceWithDistance & { number: number };

/**
 * Phase 1 stand-in: positions are to scale but the streets are drawn.
 * Phase 2 replaces this with a Google map, which Google requires for its data.
 */
export function PlacesMap({
  center,
  places,
  selectedId,
  onSelect,
}: {
  center: PlacesResponse["center"];
  places: NumberedPlace[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const lngScale = Math.cos((center.lat * Math.PI) / 180);
  const offsets = places.map((p) => ({
    x: (p.location.lng - center.lng) * lngScale,
    y: center.lat - p.location.lat,
  }));
  const reach = Math.max(0.002, ...offsets.flatMap(({ x, y }) => [Math.abs(x), Math.abs(y)]));
  const percent = (value: number) => `${50 + (value / reach) * 38}%`;

  return (
    <figure>
      <div className="relative h-72 overflow-hidden rounded-2xl bg-[#e3ecdf] lg:h-[32rem]">
        <svg aria-hidden="true" className="absolute inset-0 size-full" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <path d="M-10 232C90 210 130 262 230 236s120-52 190-40v120H-10Z" fill="#cfe3ea" />
          <g fill="none" stroke="#fff" strokeLinecap="round">
            <path strokeWidth="12" d="M-10 90 410 140M150-10l40 320" />
            <path strokeWidth="6" d="M60-10 90 310M290-10l-20 320M-10 30l420 40M-10 180l420 20" />
          </g>
        </svg>
        <div
          className="absolute size-5 -translate-1/2 rounded-full border-4 border-white bg-palm shadow"
          style={{ left: "50%", top: "50%" }}
        >
          <span className="sr-only">Search centre: {center.label}</span>
        </div>
        {places.map((place, i) => {
          const selected = place.id === selectedId;
          return (
            <button
              key={place.id}
              type="button"
              aria-label={`${place.number}, ${place.name}`}
              aria-pressed={selected}
              onClick={() => onSelect(place.id)}
              style={{ left: percent(offsets[i].x), top: percent(offsets[i].y) }}
              className={`absolute flex size-12 -translate-1/2 items-center justify-center ${selected ? "z-10" : ""}`}
            >
              <span
                className={`flex size-9 items-center justify-center rounded-full border-2 border-white font-bold shadow transition-transform ${
                  selected ? "scale-125 bg-plantain text-shito" : "bg-leaf text-white"
                }`}
              >
                {place.number}
              </span>
            </button>
          );
        })}
      </div>
      <figcaption className="mt-2 text-sm text-husk">Demo map. The streets aren’t real.</figcaption>
    </figure>
  );
}
