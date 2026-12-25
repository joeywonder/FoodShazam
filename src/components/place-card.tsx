import Link from "next/link";
import { formatDistance } from "@/lib/geo";
import { PlaceFacts } from "./place-facts";
import type { NumberedPlace } from "./places-map";

export function PlaceCard({
  place,
  miles,
  selected,
}: {
  place: NumberedPlace;
  miles: boolean;
  selected: boolean;
}) {
  return (
    <Link
      href={`/place/${place.id}`}
      id={`place-${place.id}`}
      data-selected={selected}
      className={`flex w-full gap-4 rounded-2xl p-4 ${
        selected ? "bg-plantain" : "bg-steam hover:bg-plantain/40"
      }`}
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-leaf font-bold text-white"
      >
        {place.number}
      </span>
      <span className="min-w-0 flex-1">
        <span className="mb-1.5 flex items-baseline justify-between gap-3">
          <span className="text-lg leading-snug font-bold">{place.name}</span>
          <span className="shrink-0 font-semibold">{formatDistance(place.distanceMeters, miles)}</span>
        </span>
        <PlaceFacts place={place} muted={selected ? "text-shito" : "text-husk"} />
      </span>
    </Link>
  );
}
