import type { LatLng } from "./schema/place";

const EARTH_RADIUS_M = 6_371_000;
const rad = (deg: number) => (deg * Math.PI) / 180;

export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** About 100 m. Enough to find lunch without sending an exact address. */
export function coarsen({ lat, lng }: LatLng): LatLng {
  return { lat: Number(lat.toFixed(3)), lng: Number(lng.toFixed(3)) };
}

/** The US, UK and Liberia measure road distance in miles. */
export function usesMiles(locale: string): boolean {
  return /-(US|GB|LR)$/i.test(locale);
}

export function formatDistance(meters: number, miles: boolean): string {
  if (miles) {
    const mi = meters / 1609.344;
    return mi < 0.1 ? "under 0.1 mi" : `${mi.toFixed(1)} mi`;
  }
  if (meters < 1000) return `${Math.max(100, Math.round(meters / 100) * 100)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}
