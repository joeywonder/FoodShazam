import "server-only";
import { z } from "zod";
import { AppError } from "../errors";
import type { Attribution, LatLng, Place, PlaceDetails } from "../schema/place";
import type { PlacesProvider } from "./index";

const API = "https://places.googleapis.com/v1/places";

/**
 * Google bills by the dearest field requested, so each mask lists only what
 * the app shows or needs to filter on. Nothing here is stored.
 */
const SEARCH_FIELDS = [
  "id",
  "displayName",
  "location",
  "rating",
  "priceLevel",
  "currentOpeningHours.openNow",
  "businessStatus",
  "attributions",
];
const DETAIL_FIELDS = [
  "id",
  "displayName",
  "formattedAddress",
  "rating",
  "priceLevel",
  "currentOpeningHours.openNow",
  "currentOpeningHours.weekdayDescriptions",
  "businessStatus",
  "internationalPhoneNumber",
  "websiteUri",
  "attributions",
];

const PRICE_LEVELS: Record<string, number> = {
  PRICE_LEVEL_FREE: 0,
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

/** Kinds of area that count as "a city" when someone types one. */
const AREA_TYPES = new Set([
  "locality",
  "postal_town",
  "sublocality",
  "sublocality_level_1",
  "neighborhood",
  "postal_code",
  "colloquial_area",
  "administrative_area_level_2",
  "administrative_area_level_3",
]);

const GoogleLatLng = z
  .object({ latitude: z.number().default(0), longitude: z.number().default(0) })
  .transform(({ latitude, longitude }): LatLng => ({ lat: latitude, lng: longitude }));

const GooglePlace = z.object({
  id: z.string(),
  displayName: z.object({ text: z.string() }).optional(),
  location: GoogleLatLng.optional(),
  formattedAddress: z.string().optional(),
  types: z.array(z.string()).optional(),
  rating: z.number().optional(),
  priceLevel: z.string().optional(),
  currentOpeningHours: z
    .object({
      openNow: z.boolean().optional(),
      weekdayDescriptions: z.array(z.string()).optional(),
    })
    .optional(),
  businessStatus: z.string().optional(),
  internationalPhoneNumber: z.string().optional(),
  websiteUri: z.string().optional(),
  attributions: z
    .array(z.object({ provider: z.string().optional(), providerUri: z.string().optional() }))
    .optional(),
});
type GooglePlace = z.infer<typeof GooglePlace>;

const SearchResult = z.object({ places: z.array(GooglePlace).default([]) });

async function call(url: string, fields: string[], body?: object): Promise<unknown> {
  const response = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": process.env.GOOGLE_PLACES_API_KEY!,
      "x-goog-fieldmask": fields.join(","),
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (response.ok) return response.json();
  const error = await response.json().catch(() => null);
  if (response.status === 404 || error?.error?.status === "NOT_FOUND") {
    throw new AppError("place_not_found", "This place is no longer listed.", 404);
  }
  throw new Error(`Google Places ${response.status}: ${error?.error?.message ?? "no details"}`);
}

const search = async (body: object, fields: string[]) =>
  SearchResult.parse(
    await call(`${API}:searchText`, fields.map((f) => `places.${f}`), {
      languageCode: "en",
      ...body,
    }),
  ).places;

const webUrl = (value: string | undefined) =>
  value && /^https?:\/\//i.test(value) && URL.canParse(value) ? value : null;

function shared(place: GooglePlace) {
  const closed = place.businessStatus?.startsWith("CLOSED") ?? false;
  return {
    id: place.id,
    rating: place.rating && place.rating >= 1 ? place.rating : null,
    priceLevel: PRICE_LEVELS[place.priceLevel ?? ""] ?? null,
    openNow: closed ? false : (place.currentOpeningHours?.openNow ?? null),
    attributions: (place.attributions ?? []).flatMap(({ provider, providerUri }): Attribution[] =>
      provider ? [{ provider, providerUri: webUrl(providerUri) }] : [],
    ),
  };
}

function wrapLongitude(lng: number) {
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

/** A box reaching `km` from the centre each way. Google allows only a rectangle. */
export function boxAround(center: LatLng, km: number) {
  const latReach = km / 111.32;
  const lngReach = Math.min(
    89,
    latReach / Math.max(0.01, Math.cos((center.lat * Math.PI) / 180)),
  );
  return {
    low: {
      latitude: Math.max(-90, center.lat - latReach),
      longitude: wrapLongitude(center.lng - lngReach),
    },
    high: {
      latitude: Math.min(90, center.lat + latReach),
      longitude: wrapLongitude(center.lng + lngReach),
    },
  };
}

export const googlePlaces: PlacesProvider = {
  /** Two cheap calls: an ID-only search (free), then its position and type. */
  async findCity(city) {
    const [match] = await search({ textQuery: city, pageSize: 1 }, ["id"]);
    if (!match) return null;
    const place = GooglePlace.parse(
      await call(`${API}/${match.id}?languageCode=en`, [
        "id",
        "location",
        "types",
        "formattedAddress",
      ]),
    );
    if (!place.location || !place.types?.some((type) => AREA_TYPES.has(type))) return null;
    return { ...place.location, label: place.formattedAddress ?? city };
  },

  async search(text, center, radiusKm) {
    const places = await search(
      {
        textQuery: text,
        includedType: "restaurant",
        pageSize: 10,
        locationRestriction: { rectangle: boxAround(center, radiusKm) },
      },
      SEARCH_FIELDS,
    );
    return places.flatMap((place): Place[] => {
      if (!place.displayName?.text || !place.location) return [];
      if (["CLOSED_PERMANENTLY", "FUTURE_OPENING"].includes(place.businessStatus ?? "")) return [];
      return [{ ...shared(place), name: place.displayName.text, location: place.location }];
    });
  },

  async details(id): Promise<PlaceDetails> {
    const place = GooglePlace.parse(
      await call(`${API}/${encodeURIComponent(id)}?languageCode=en`, DETAIL_FIELDS),
    );
    const closure = { CLOSED_TEMPORARILY: "temporary", CLOSED_PERMANENTLY: "permanent" } as const;
    return {
      ...shared(place),
      name: place.displayName?.text ?? "Unnamed place",
      address: place.formattedAddress ?? null,
      hours: place.currentOpeningHours?.weekdayDescriptions ?? null,
      phone: place.internationalPhoneNumber ?? null,
      website: webUrl(place.websiteUri),
      closure: closure[place.businessStatus as keyof typeof closure] ?? null,
    };
  },
};
