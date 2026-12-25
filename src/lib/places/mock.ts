import "server-only";
import { AppError } from "../errors";
import type { LatLng, Place, PlaceDetails } from "../schema/place";
import type { PlacesProvider } from "./index";

const CITIES: Record<string, LatLng & { label: string }> = {
  accra: { lat: 5.6037, lng: -0.187, label: "Accra" },
  kumasi: { lat: 6.6885, lng: -1.6244, label: "Kumasi" },
  lagos: { lat: 6.5244, lng: 3.3792, label: "Lagos" },
  london: { lat: 51.5072, lng: -0.1276, label: "London" },
  "new york": { lat: 40.7128, lng: -74.006, label: "New York" },
  toronto: { lat: 43.6532, lng: -79.3832, label: "Toronto" },
};

type DemoPlace = Omit<Place, "location" | "attributions"> & { north: number; east: number };

/** Clearly fake names. Offsets are in metres from the search centre. */
const DEMO: DemoPlace[] = [
  { id: "demo-1", name: "Demo Chop Bar", rating: 4.6, priceLevel: 1, openNow: true, north: 320, east: 260 },
  { id: "demo-2", name: "Example Kitchen", rating: 4.3, priceLevel: 2, openNow: true, north: -540, east: 610 },
  { id: "demo-3", name: "Sample Grill", rating: 3.9, priceLevel: 2, openNow: false, north: 880, east: -720 },
  { id: "demo-4", name: "Placeholder Canteen", rating: null, priceLevel: null, openNow: null, north: -1150, east: -480 },
  { id: "demo-5", name: "Test Table Restaurant", rating: 4.8, priceLevel: 3, openNow: true, north: 1450, east: 1100 },
];

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function offset(center: LatLng, north: number, east: number): LatLng {
  const metersPerDegree = 111_320;
  const cos = Math.max(0.01, Math.cos((center.lat * Math.PI) / 180));
  return {
    lat: center.lat + north / metersPerDegree,
    lng: center.lng + east / (metersPerDegree * cos),
  };
}

export const mockPlaces: PlacesProvider = {
  async findCity(name) {
    const city = CITIES[name.split(",")[0].trim().toLowerCase()];
    if (city) return city;
    const known = Object.values(CITIES).map((c) => c.label).join(", ");
    throw new AppError("city_not_found", `Demo mode only knows these cities: ${known}.`, 404);
  },

  async search(_text, center, _radiusKm, scenario) {
    await pause(700);
    if (scenario === "failure") throw new Error("mock places failure");
    if (scenario === "none") return [];
    return DEMO.map(({ north, east, ...place }) => ({
      ...place,
      location: offset(center, north, east),
      attributions: [],
    }));
  },

  async details(id): Promise<PlaceDetails> {
    await pause(400);
    const place = DEMO.find((p) => p.id === id);
    if (!place) throw new AppError("place_not_found", "This place is no longer listed.", 404);
    const { name, rating, priceLevel, openNow } = place;
    const known = openNow !== null;
    return {
      id,
      name,
      rating,
      priceLevel,
      openNow,
      attributions: [],
      closure: null,
      address: known ? "1 Example Street, Demo City" : null,
      hours: known ? DAYS.map((day) => `${day}: 9:00 AM – 9:00 PM`) : null,
      // A number and site reserved for fiction and examples.
      phone: known ? "+44 20 7946 0000" : null,
      website: known ? "https://example.com/" : null,
    };
  },
};
