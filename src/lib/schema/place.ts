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

/** null always means "unknown" and is shown that way, never filled in. */
export const PlaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  location: LatLngSchema,
  rating: z.number().min(1).max(5).nullable(),
  priceLevel: z.number().int().min(0).max(4).nullable(),
  openNow: z.boolean().nullable(),
});

export const PlacesRequestSchema = z.object({
  dishName: z.string().trim().min(1).max(80),
  location: LocationInputSchema,
  clues: CluesSchema.default([]),
  scenario: z.string().max(40).optional(),
});

export type LatLng = z.infer<typeof LatLngSchema>;
export type LocationInput = z.infer<typeof LocationInputSchema>;
export type Place = z.infer<typeof PlaceSchema>;
export type PlaceWithDistance = Place & { distanceMeters: number };
