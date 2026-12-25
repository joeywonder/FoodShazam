import type { PlacesResponse } from "@/lib/schema/api";
import type { PlaceWithDistance } from "@/lib/schema/place";
import { DemoMap } from "./demo-map";
import { GoogleMap } from "./google-map";

export type NumberedPlace = PlaceWithDistance & { number: number };

export type MapProps = {
  center: PlacesResponse["center"];
  places: NumberedPlace[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

/** This key is public by design. Restrict it to your domain in Google Cloud. */
const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;

/** Without a key, real places are listed but not mapped. */
export const canShowMap = (demo: boolean) => demo || Boolean(MAPS_KEY);

export function PlacesMap({ demo, ...props }: MapProps & { demo: boolean }) {
  if (demo) return <DemoMap {...props} />;
  return MAPS_KEY ? <GoogleMap apiKey={MAPS_KEY} {...props} /> : null;
}
