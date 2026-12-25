import type { Place } from "@/lib/schema/place";

export const PRICE_WORDS = ["Free", "Inexpensive", "Moderate", "Expensive", "Very expensive"];

const Unknown = ({ what }: { what: string }) => <span>{what} unknown</span>;

/** Open now, rating and price. Missing values are said to be unknown. */
export function PlaceFacts({
  place,
  muted = "text-husk",
}: {
  place: Pick<Place, "openNow" | "rating" | "priceLevel">;
  /** Colour for unknown values, which depends on the background. */
  muted?: string;
}) {
  const { openNow, rating, priceLevel } = place;
  return (
    <span className="flex flex-wrap gap-x-4 gap-y-1">
      {openNow === null ? (
        <span className={muted}><Unknown what="Hours" /></span>
      ) : (
        <span className="font-semibold">{openNow ? "Open now" : "Closed now"}</span>
      )}
      {rating === null ? (
        <span className={muted}><Unknown what="Rating" /></span>
      ) : (
        <span>
          <span aria-hidden="true">★ {rating.toFixed(1)}</span>
          <span className="sr-only">Rated {rating.toFixed(1)} out of 5</span>
        </span>
      )}
      {priceLevel === null ? (
        <span className={muted}><Unknown what="Price" /></span>
      ) : (
        <span>{PRICE_WORDS[priceLevel]}</span>
      )}
    </span>
  );
}
