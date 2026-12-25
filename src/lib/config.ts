import "server-only";

/**
 * Each half of the app uses real data once its key is set, and clearly labelled
 * demo data until then. Read at request time, so there's no stale build value.
 */
export const usesDemoScans = () => !process.env.ANTHROPIC_API_KEY;
export const usesDemoPlaces = () => !process.env.GOOGLE_PLACES_API_KEY;
