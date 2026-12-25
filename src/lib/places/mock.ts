import "server-only";
import { AppError } from "../errors";
import type { LatLng, Place } from "../schema/place";
import type { PlacesProvider } from "./index";

const CITIES: Record<string, LatLng & { label: string }> = {
  accra: { lat: 5.6037, lng: -0.187, label: "Accra" },
  kumasi: { lat: 6.6885, lng: -1.6244, label: "Kumasi" },
  lagos: { lat: 6.5244, lng: 3.3792, label: "Lagos" },
  london: { lat: 51.5072, lng: -0.1276, label: "London" },
  "new york": { lat: 40.7128, lng: -74.006, label: "New York" },
  toronto: { lat: 43.6532, lng: -79.3832, label: "Toronto" },
};

/** Clearly fake names. Offsets are in metres from the search centre. */
const DEMO: (Omit<Place, "location"> & { north: number; east: number })[] = [
  { id: "demo-1", name: "Demo Chop Bar", rating: 4.6, priceLevel: 1, openNow: true, north: 320, east: 260 },
  { id: "demo-2", name: "Example Kitchen", rating: 4.3, priceLevel: 2, openNow: true, north: -540, east: 610 },
  { id: "demo-3", name: "Sample Grill", rating: 3.9, priceLevel: 2, openNow: false, north: 880, east: -720 },
  { id: "demo-4", name: "Placeholder Canteen", rating: null, priceLevel: null, openNow: null, north: -1150, east: -480 },
  { id: "demo-5", name: "Test Table Restaurant", rating: 4.8, priceLevel: 3, openNow: true, north: 1450, east: 1100 },
];

function offset(center: LatLng, north: number, east: number): LatLng {
  const metersPerDegree = 111_320;
  const cos = Math.max(0.01, Math.cos((center.lat * Math.PI) / 180));
  return {
    lat: center.lat + north / metersPerDegree,
    lng: center.lng + east / (metersPerDegree * cos),
  };
}

export const mockPlaces: PlacesProvider = async ({ location, scenario }) => {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (scenario === "failure") throw new Error("mock places failure");

  let center: LatLng & { label: string };
  if (location.type === "coords") {
    center = { ...location.coords, label: "your location" };
  } else {
    const city = CITIES[location.city.split(",")[0].trim().toLowerCase()];
    if (!city) {
      const known = Object.values(CITIES).map((c) => c.label).join(", ");
      throw new AppError(
        "city_not_found",
        `Demo mode only knows these cities: ${known}.`,
        404,
      );
    }
    center = city;
  }

  const places =
    scenario === "none"
      ? []
      : DEMO.map(({ north, east, ...place }) => ({
          ...place,
          location: offset(center, north, east),
        }));
  return { center, places };
};
