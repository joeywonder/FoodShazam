import "server-only";
import { z } from "zod";
import { findNamedRestaurant, isSameRestaurant } from "../evidence";
import { distanceMeters } from "../geo";
import type { PlacesResponse } from "../schema/api";
import type { Clue } from "../schema/dish";
import { LatLngSchema, PlaceSchema, type LocationInput } from "../schema/place";
import { mockPlaces } from "./mock";

export type PlacesQuery = {
  dishName: string;
  location: LocationInput;
  scenario?: string;
};

export type PlacesProvider = (query: PlacesQuery) => Promise<unknown>;

const ProviderResultSchema = z.object({
  center: LatLngSchema.extend({ label: z.string() }),
  places: z.array(PlaceSchema),
});

/** Phase 2 adds the Google Places provider here. */
const provider: PlacesProvider = mockPlaces;

export async function findPlaces(
  query: PlacesQuery & { clues: Clue[] },
): Promise<PlacesResponse> {
  const { clues, ...rest } = query;
  const { center, places } = ProviderResultSchema.parse(await provider(rest));
  const withDistance = places.map((place) => ({
    ...place,
    distanceMeters: Math.round(distanceMeters(center, place.location)),
  }));

  const named = findNamedRestaurant(clues);
  if (!named) return { center, named: null, likely: withDistance };

  const isMatch = (p: { name: string }) => isSameRestaurant(p.name, named.name);
  return {
    center,
    named: { ...named, matches: withDistance.filter(isMatch) },
    likely: withDistance.filter((p) => !isMatch(p)),
  };
}
