import type { Clue, Identification } from "./dish";
import type { LatLng, PlaceDetails, PlaceWithDistance } from "./place";

export type ErrorCode =
  | "bad_request"
  | "invalid_image"
  | "image_too_large"
  | "rate_limited"
  | "identify_failed"
  | "city_not_found"
  | "place_not_found"
  | "places_failed"
  | "network";

export type ApiError = { error: { code: ErrorCode; message: string } };

/** `demo` marks made-up data, so the screens can say so. */
export type ScanResponse = { identification: Identification; demo: boolean };

export type PlaceResponse = { place: PlaceDetails; demo: boolean };

export type PlacesResponse = {
  center: LatLng & { label: string };
  radiusKm: number;
  demo: boolean;
  /**
   * Set only when words in the photo or post name a restaurant.
   * `matches` are nearby places with that name; it can be empty.
   */
  named: { name: string; evidence: Clue; matches: PlaceWithDistance[] } | null;
  /** Everything else, in the provider's own relevance order. */
  likely: PlaceWithDistance[];
};
