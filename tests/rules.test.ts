import { describe, expect, it } from "vitest";
import { removeAllergenClaims } from "@/lib/allergens";
import { findNamedRestaurant, isSameRestaurant } from "@/lib/evidence";
import { dishStep, NO_CHOICE } from "@/lib/flow";
import { coarsen, distanceMeters, formatDistance, usesMiles } from "@/lib/geo";
import { IdentificationSchema, type Clue, type Dish } from "@/lib/schema/dish";

const dish = (over: Partial<Dish> = {}): Dish => ({
  name: "Jollof rice",
  alternateNames: [],
  cuisine: null,
  culturalOrigin: null,
  description: null,
  confidence: 0.9,
  alternatives: [],
  ...over,
});
const clue = (text: string, restaurantName: string | null): Clue => ({
  type: "signage",
  text,
  restaurantName,
});

describe("naming an exact restaurant", () => {
  it("needs the name to appear in the quoted text", () => {
    expect(findNamedRestaurant([clue("AUNTIE MUNI: waakye", "Auntie Muni")])?.name).toBe("Auntie Muni");
    expect(findNamedRestaurant([clue("Open daily 9 to 5", "Auntie Muni")])).toBeNull();
    expect(findNamedRestaurant([clue("Fresh fish", null)])).toBeNull();
    expect(findNamedRestaurant([])).toBeNull();
  });
  it("ignores case, accents and apostrophes but not partial words", () => {
    expect(findNamedRestaurant([clue("CAFE MULLERS", "Café Müller's")])).not.toBeNull();
    expect(findNamedRestaurant([clue("Barbados nights", "Bar")])).toBeNull();
    expect(isSameRestaurant("Luigi's", "Luigis Pizzeria")).toBe(true);
    expect(isSameRestaurant("Grill", "Grillhouse")).toBe(false);
  });
});

describe("which dish step to show", () => {
  const result = (d: Dish) => ({ status: "dish" as const, dish: d, clues: [] });
  it("lets the person choose below 0.7 and not at 0.7", () => {
    expect(dishStep(result(dish({ confidence: 0.69 })), NO_CHOICE).step).toBe("pick-match");
    expect(dishStep(result(dish({ confidence: 0.7 })), NO_CHOICE).step).toBe("show");
  });
  it("asks which dish first, then still checks confidence", () => {
    const unsure = dish({ name: "Waakye", confidence: 0.4 });
    const many = { status: "multiple_dishes" as const, dishes: [dish(), unsure], clues: [] };
    expect(dishStep(many, NO_CHOICE).step).toBe("pick-dish");
    expect(dishStep(many, { ...NO_CHOICE, candidate: unsure }).step).toBe("pick-match");
    expect(dishStep(many, { ...NO_CHOICE, candidate: dish() }).step).toBe("show");
  });
  it("reopens the choices when a match is rejected", () => {
    expect(dishStep(result(dish()), { ...NO_CHOICE, rejected: true }).step).toBe("pick-match");
  });
  it("shows nothing without a dish", () => {
    expect(dishStep(null, NO_CHOICE).step).toBe("none");
    expect(dishStep({ status: "blurry" }, NO_CHOICE).step).toBe("none");
  });
});

describe("AI output", () => {
  it("is rejected when it breaks the shape", () => {
    const wrap = (d: unknown) => IdentificationSchema.safeParse({ status: "dish", dish: d, clues: [] }).success;
    expect(wrap(dish())).toBe(true);
    expect(wrap(dish({ confidence: 1.2 }))).toBe(false);
    expect(wrap({ ...dish(), name: " " })).toBe(false);
    const alternative = { name: "x", cuisine: null, description: null };
    expect(wrap(dish({ alternatives: Array(4).fill(alternative) }))).toBe(false);
  });
  it.each([
    "A gluten-free stew.",
    "Naturally nut free.",
    "Safe for people with allergies.",
    "Contains no dairy.",
    "Made without eggs.",
  ])("loses the allergen claim in %j", (description) => {
    const cleaned = removeAllergenClaims({ status: "dish", dish: dish({ description }), clues: [] });
    expect(cleaned).toMatchObject({ dish: { description: null } });
  });
  it("keeps ordinary descriptions", () => {
    const description = "Rice and fish cooked in tomato sauce with peanuts.";
    const kept = removeAllergenClaims({ status: "dish", dish: dish({ description }), clues: [] });
    expect(kept).toMatchObject({ dish: { description } });
  });
});

describe("distance", () => {
  it("measures and formats", () => {
    const accra = { lat: 5.6037, lng: -0.187 };
    const kumasi = { lat: 6.6885, lng: -1.6244 };
    expect(distanceMeters(accra, kumasi) / 1000).toBeCloseTo(199.6, -1);
    expect(formatDistance(412, false)).toBe("400 m");
    expect(formatDistance(1810, false)).toBe("1.8 km");
    expect(formatDistance(1810, true)).toBe("1.1 mi");
    expect(usesMiles("en-US")).toBe(true);
    expect(usesMiles("en-GH")).toBe(false);
  });
  it("rounds location before it's sent", () => {
    expect(coarsen({ lat: 5.603716, lng: -0.186964 })).toEqual({ lat: 5.604, lng: -0.187 });
  });
});
