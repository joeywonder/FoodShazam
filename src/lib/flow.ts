import {
  CONFIDENCE_THRESHOLD,
  type Alternative,
  type Dish,
  type Identification,
} from "./schema/dish";

/** The dish we show. `source` says who decided: the app or the person. */
export type ChosenDish = Omit<Dish, "confidence" | "alternatives"> & {
  source: "matched" | "picked" | "typed";
};

export type DishStep =
  | { step: "none" }
  | { step: "pick-dish"; dishes: Dish[] }
  | { step: "pick-match"; dish: Dish }
  | { step: "show"; dish: ChosenDish; from: Dish | null };

export type Choice = {
  /** Which dish on the plate, when there are several. */
  candidate: Dish | null;
  /** What the person chose, if they had to or wanted to. */
  chosen: ChosenDish | null;
  /** They said the match was wrong. */
  rejected: boolean;
};

export const NO_CHOICE: Choice = { candidate: null, chosen: null, rejected: false };

export function fromDish(dish: Dish, source: ChosenDish["source"]): ChosenDish {
  const { name, alternateNames, cuisine, culturalOrigin, description } = dish;
  return { name, alternateNames, cuisine, culturalOrigin, description, source };
}

export function fromAlternative(alternative: Alternative): ChosenDish {
  return { ...alternative, alternateNames: [], culturalOrigin: null, source: "picked" };
}

export function fromTypedName(name: string): ChosenDish {
  return {
    name,
    alternateNames: [],
    cuisine: null,
    culturalOrigin: null,
    description: null,
    source: "typed",
  };
}

export function dishStep(result: Identification | null, choice: Choice): DishStep {
  if (!result || result.status === "not_food" || result.status === "blurry") {
    return { step: "none" };
  }
  const dish = result.status === "dish" ? result.dish : choice.candidate;
  if (choice.chosen) return { step: "show", dish: choice.chosen, from: dish };
  if (!dish) {
    return result.status === "multiple_dishes"
      ? { step: "pick-dish", dishes: result.dishes }
      : { step: "none" };
  }
  if (choice.rejected || dish.confidence < CONFIDENCE_THRESHOLD) {
    return { step: "pick-match", dish };
  }
  return { step: "show", dish: fromDish(dish, "matched"), from: dish };
}
