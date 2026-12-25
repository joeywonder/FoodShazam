import { z } from "zod";
import { CluesSchema } from "./dish";

export const LatLngSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const LocationInputSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("coords"), coords: LatLngSchema }),
  z.object({ type: z.literal("city"), city: z.string().trim().min(2).max(100) }),
]);

/** Data suppliers Google asks us to credit next to a place. */
const AttributionSchema = z.object({
  provider: z.string().min(1),
  providerUri: z.url({ protocol: /^https?$/ }).nullable(),
});

/** null always means "unknown" and is shown that way, never filled in. */
export const PlaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  location: LatLngSchema,
  rating: z.number().min(1).max(5).nullable(),
  priceLevel: z.number().int().min(0).max(4).nullable(),
  openNow: z.boolean().nullable(),
  attributions: z.array(AttributionSchema),
});

export const PlaceDetailsSchema = PlaceSchema.omit({ location: true }).extend({
  address: z.string().nullable(),
  /** One line per day, already in words. */
  hours: z.array(z.string()).nullable(),
  phone: z.string().nullable(),
  website: z.url({ protocol: /^https?$/ }).nullable(),
  closure: z.enum(["temporary", "permanent"]).nullable(),
});

export const PlacesRequestSchema = z.object({
  dishName: z.string().trim().min(1).max(80),
  location: LocationInputSchema,
  /** Search 40 km around instead of 10 km. */
  wide: z.boolean().default(false),
  clues: CluesSchema.default([]),
  scenario: z.string().max(40).optional(),
});

export type LatLng = z.infer<typeof LatLngSchema>;
export type LocationInput = z.infer<typeof LocationInputSchema>;
export type Attribution = z.infer<typeof AttributionSchema>;
export type Place = z.infer<typeof PlaceSchema>;
export type PlaceDetails = z.infer<typeof PlaceDetailsSchema>;
export type PlaceWithDistance = Place & { distanceMeters: number };
