import "server-only";
import { z } from "zod";
import { usesDemoPlaces } from "../config";
import { AppError } from "../errors";
import { findNamedRestaurant, isSameRestaurant } from "../evidence";
import { distanceMeters } from "../geo";
import type { PlaceResponse, PlacesResponse } from "../schema/api";
import {
  PlaceDetailsSchema,
  PlaceSchema,
  type LatLng,
  type Place,
  type PlaceDetails,
  type PlacesRequestSchema,
} from "../schema/place";
import { googlePlaces } from "./google";
import { mockPlaces } from "./mock";

export type PlacesProvider = {
  /** null when the text isn't a town, city or district. */
  findCity(city: string): Promise<(LatLng & { label: string }) | null>;
  search(text: string, center: LatLng, radiusKm: number, scenario?: string): Promise<Place[]>;
  details(id: string): Promise<PlaceDetails>;
};

const RADIUS_KM = { near: 10, wide: 40 };

const pickProvider = () => (usesDemoPlaces() ? mockPlaces : googlePlaces);

export async function findPlaces(
  query: z.infer<typeof PlacesRequestSchema>,
): Promise<PlacesResponse> {
  const { dishName, location, clues, scenario } = query;
  const provider = pickProvider();
  const radiusKm = query.wide ? RADIUS_KM.wide : RADIUS_KM.near;

  const center =
    location.type === "coords"
      ? { ...location.coords, label: "your location" }
      : await provider.findCity(location.city);
  if (!center) {
    throw new AppError(
      "city_not_found",
      "We couldn’t find that city. Check the spelling, or add the country.",
      404,
    );
  }

  const find = async (text: string) =>
    z
      .array(PlaceSchema)
      .parse(await provider.search(text, center, radiusKm, scenario))
      .map((place) => ({
        ...place,
        distanceMeters: Math.round(distanceMeters(center, place.location)),
      }));

  // A restaurant named in the photo may not rank for the dish, so look it up too.
  const named = findNamedRestaurant(clues);
  const [forDish, forName] = await Promise.all([
    find(dishName),
    named ? find(named.name) : [],
  ]);

  const base = { center, radiusKm, demo: usesDemoPlaces() };
  if (!named) return { ...base, named: null, likely: forDish };

  const matches = new Map(
    [...forDish, ...forName]
      .filter((place) => isSameRestaurant(place.name, named.name))
      .map((place) => [place.id, place]),
  );
  return {
    ...base,
    named: { ...named, matches: [...matches.values()] },
    likely: forDish.filter((place) => !matches.has(place.id)),
  };
}

export async function getPlace(id: string): Promise<PlaceResponse> {
  return {
    place: PlaceDetailsSchema.parse(await pickProvider().details(id)),
    demo: usesDemoPlaces(),
  };
}
