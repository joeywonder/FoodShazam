import "server-only";
import type { Dish, Identification } from "../schema/dish";
import type { Identifier } from "./index";

const jollof: Dish = {
  name: "Jollof rice",
  alternateNames: ["Benachin", "Riz au gras"],
  cuisine: "West African",
  culturalOrigin: "Senegambia, now cooked across West Africa",
  description:
    "Rice simmered in a tomato, onion and pepper stew until it turns deep orange and smoky.",
  confidence: 0.94,
  alternatives: [
    {
      name: "Thieboudienne",
      cuisine: "Senegalese",
      description: "Broken rice and fish cooked in tomato sauce with vegetables.",
    },
    {
      name: "Jambalaya",
      cuisine: "Louisiana Creole",
      description: "Rice cooked in one pot with sausage, meat or seafood.",
    },
  ],
};

const waakye: Dish = {
  name: "Waakye",
  alternateNames: ["Rice and beans"],
  cuisine: "Ghanaian",
  culturalOrigin: "Northern Ghana",
  description: "Rice and beans cooked with sorghum leaves, which turn it reddish brown.",
  confidence: 0.52,
  alternatives: [
    {
      name: "Rice and peas",
      cuisine: "Jamaican",
      description: "Rice with kidney beans or pigeon peas, coconut milk and thyme.",
    },
    {
      name: "Gallo pinto",
      cuisine: "Costa Rican and Nicaraguan",
      description: "Cooked rice fried with beans, onion and sweet pepper.",
    },
    {
      name: "Moros y cristianos",
      cuisine: "Cuban",
      description: "White rice and black beans cooked together in one pot.",
    },
  ],
};

const kelewele: Dish = {
  name: "Kelewele",
  alternateNames: [],
  cuisine: "Ghanaian",
  culturalOrigin: "Ghana",
  description: "Ripe plantain cubes fried with ginger, chilli and spices.",
  confidence: 0.88,
  alternatives: [],
};

const RESULTS: Record<string, Identification> = {
  confident: { status: "dish", dish: jollof, clues: [] },
  unsure: { status: "dish", dish: waakye, clues: [] },
  sign: {
    status: "dish",
    dish: jollof,
    clues: [
      {
        type: "signage",
        text: "DEMO CHOP BAR: open daily",
        restaurantName: "Demo Chop Bar",
      },
    ],
  },
  multiple: {
    status: "multiple_dishes",
    dishes: [jollof, kelewele, waakye],
    clues: [],
  },
  not_food: { status: "not_food" },
  blurry: { status: "blurry" },
};

export const mockIdentifier: Identifier = async (_photo, scenario = "confident") => {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  if (scenario === "failure") throw new Error("mock identification failure");
  return RESULTS[scenario] ?? RESULTS.confident;
};
