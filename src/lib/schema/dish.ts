import { z } from "zod";

/** Below this, the person picks from the alternatives instead of us deciding. */
export const CONFIDENCE_THRESHOLD = 0.7;

const text = (max: number) => z.string().trim().min(1).max(max);

export const AlternativeSchema = z.object({
  name: text(80),
  cuisine: text(60).nullable(),
  description: text(300).nullable(),
});

export const DishSchema = z.object({
  name: text(80),
  alternateNames: z.array(text(80)).max(6),
  cuisine: text(60).nullable(),
  culturalOrigin: text(120).nullable(),
  description: text(300).nullable(),
  confidence: z.number().min(0).max(1),
  alternatives: z.array(AlternativeSchema).max(3),
});

export const ClueSchema = z.object({
  type: z.enum(["signage", "caption", "location_tag"]),
  /** Words exactly as they appear in the photo or post. */
  text: text(200),
  /** The restaurant name within `text`, or null if the words don't name one. */
  restaurantName: text(120).nullable(),
});

export const CluesSchema = z.array(ClueSchema).max(5);

export const IdentificationSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("dish"), dish: DishSchema, clues: CluesSchema }),
  z.object({
    status: z.literal("multiple_dishes"),
    dishes: z.array(DishSchema).min(2).max(6),
    clues: CluesSchema,
  }),
  z.object({ status: z.literal("not_food") }),
  z.object({ status: z.literal("blurry") }),
]);

export type Alternative = z.infer<typeof AlternativeSchema>;
export type Dish = z.infer<typeof DishSchema>;
export type Clue = z.infer<typeof ClueSchema>;
export type Identification = z.infer<typeof IdentificationSchema>;
