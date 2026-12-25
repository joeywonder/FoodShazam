import type { Identification } from "./schema/dish";

const CLAIM =
  /\b(allerg\w*|(?:gluten|nut|peanut|dairy|lactose|egg|soy|wheat|shellfish|fish|sesame)[\s-]*free|free (?:of|from)|(?:contains|has|with) no\b|without (?:any )?(?:nuts?|peanuts?|gluten|dairy|milk|eggs?|soy|wheat|shellfish|fish|sesame)|safe (?:for|to eat))/i;

const clean = (text: string | null) => (text && CLAIM.test(text) ? null : text);

/** Drops any description that could be read as an allergen-safety claim. */
export function removeAllergenClaims(result: Identification): Identification {
  const cleanDish = <T extends { description: string | null }>(d: T): T => ({
    ...d,
    description: clean(d.description),
  });
  if (result.status === "dish") {
    const dish = cleanDish(result.dish);
    return {
      ...result,
      dish: { ...dish, alternatives: dish.alternatives.map(cleanDish) },
    };
  }
  if (result.status === "multiple_dishes") {
    return {
      ...result,
      dishes: result.dishes.map((d) => {
        const dish = cleanDish(d);
        return { ...dish, alternatives: dish.alternatives.map(cleanDish) };
      }),
    };
  }
  return result;
}
