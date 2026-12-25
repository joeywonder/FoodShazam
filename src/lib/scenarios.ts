/** Demo-mode outcomes. The mock can't see photos, so the tester picks one. */
export const SCAN_SCENARIOS = {
  confident: "Clear match (jollof rice)",
  unsure: "Not sure (waakye or similar)",
  sign: "Restaurant sign in the photo",
  multiple: "Several dishes",
  not_food: "Not food",
  blurry: "Blurry photo",
  failure: "Dish service is down",
} as const;

export const PLACES_SCENARIOS = {
  normal: "Places found",
  none: "No places found",
  failure: "Places service is down",
} as const;

export type ScanScenario = keyof typeof SCAN_SCENARIOS;
export type PlacesScenario = keyof typeof PLACES_SCENARIOS;
