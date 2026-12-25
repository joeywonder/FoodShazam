import { z } from "zod";
import type { Dish, Identification } from "../schema/dish";

/**
 * What we ask Claude for. Looser than IdentificationSchema on purpose: one
 * alternative too many shouldn't throw away a good answer, so
 * toIdentification() trims it and the strict schema checks the result.
 */
export const ModelOutputSchema = z.object({
  photo: z.enum(["food", "not_food", "too_blurry"]),
  dishes: z.array(
    z.object({
      name: z.string(),
      alternate_names: z.array(z.string()),
      cuisine: z.string().nullable(),
      cultural_origin: z.string().nullable(),
      description: z.string().nullable(),
      confidence: z.number(),
      alternatives: z.array(
        z.object({
          name: z.string(),
          cuisine: z.string().nullable(),
          description: z.string().nullable(),
        }),
      ),
    }),
  ),
  restaurant_clues: z.array(
    z.object({
      type: z.enum(["signage", "caption", "location_tag"]),
      text: z.string(),
      restaurant_name: z.string().nullable(),
    }),
  ),
});

type ModelOutput = z.infer<typeof ModelOutputSchema>;

/** Trims, turns blanks into null, and cuts overlong text at a word. */
function tidy(value: string | null, max: number): string | null {
  const text = value?.trim() ?? "";
  if (!text) return null;
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max / 2)).trimEnd()}…`;
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function toDish(raw: ModelOutput["dishes"][number]): Dish | null {
  const name = tidy(raw.name, 80);
  if (!name) return null;

  const alternatives: Dish["alternatives"] = [];
  for (const option of raw.alternatives) {
    const optionName = tidy(option.name, 80);
    if (!optionName || sameName(optionName, name)) continue;
    if (alternatives.some((a) => sameName(a.name, optionName))) continue;
    alternatives.push({
      name: optionName,
      cuisine: tidy(option.cuisine, 60),
      description: tidy(option.description, 300),
    });
  }

  return {
    name,
    alternateNames: raw.alternate_names
      .map((n) => tidy(n, 80))
      .filter((n): n is string => n !== null && !sameName(n, name))
      .slice(0, 6),
    cuisine: tidy(raw.cuisine, 60),
    culturalOrigin: tidy(raw.cultural_origin, 120),
    description: tidy(raw.description, 300),
    confidence: Math.min(1, Math.max(0, raw.confidence)),
    alternatives: alternatives.slice(0, 3),
  };
}

export function toIdentification(output: ModelOutput): Identification {
  if (output.photo === "not_food") return { status: "not_food" };
  if (output.photo === "too_blurry") return { status: "blurry" };

  const dishes: Dish[] = [];
  for (const raw of output.dishes) {
    const dish = toDish(raw);
    if (dish && !dishes.some((d) => sameName(d.name, dish.name))) dishes.push(dish);
  }
  if (dishes.length === 0) throw new Error("the model saw food but named no dish");

  const clues = output.restaurant_clues
    .filter((clue) => clue.text.trim())
    .slice(0, 5)
    .map((clue) => ({
      type: clue.type,
      text: tidy(clue.text, 200)!,
      restaurantName: tidy(clue.restaurant_name, 120),
    }));

  return dishes.length === 1
    ? { status: "dish", dish: dishes[0], clues }
    : { status: "multiple_dishes", dishes: dishes.slice(0, 6), clues };
}
