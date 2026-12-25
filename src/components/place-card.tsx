import { formatDistance } from "@/lib/geo";
import type { NumberedPlace } from "./places-map";

const PRICE_WORDS = ["Free", "Inexpensive", "Moderate", "Expensive", "Very expensive"];

const Unknown = ({ what }: { what: string }) => <span className="text-husk">{what} unknown</span>;

export function PlaceCard({
  place,
  miles,
  selected,
  onSelect,
}: {
  place: NumberedPlace;
  miles: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const { rating, priceLevel, openNow } = place;
  return (
    <button
      type="button"
      id={`place-${place.id}`}
      aria-pressed={selected}
      onClick={() => onSelect(place.id)}
      className={`flex w-full gap-4 rounded-2xl p-4 text-left ${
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
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-lg leading-snug font-bold">{place.name}</span>
          <span className="shrink-0 font-semibold">{formatDistance(place.distanceMeters, miles)}</span>
        </span>
        <span className={`mt-1.5 flex flex-wrap gap-x-4 gap-y-1 ${selected ? "[&_.text-husk]:text-shito" : ""}`}>
          {openNow === null ? (
            <Unknown what="Hours" />
          ) : (
            <span className={`font-semibold ${selected ? "text-shito" : openNow ? "text-leaf" : "text-palm"}`}>
              {openNow ? "Open now" : "Closed now"}
            </span>
          )}
          {rating === null ? (
            <Unknown what="Rating" />
          ) : (
            <span>
              <span aria-hidden="true">★ {rating.toFixed(1)}</span>
              <span className="sr-only">Rated {rating.toFixed(1)} out of 5</span>
            </span>
          )}
          {priceLevel === null ? <Unknown what="Price" /> : <span>{PRICE_WORDS[priceLevel]}</span>}
        </span>
      </span>
    </button>
  );
}
