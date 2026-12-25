import type { PlaceDetails } from "./schema/place";

/** Google's documented link format. Opens the Maps app when it's installed. */
export function directionsUrl({ id, name, address }: Pick<PlaceDetails, "id" | "name" | "address">) {
  const query = new URLSearchParams({
    api: "1",
    destination: address ? `${name}, ${address}` : name,
    destination_place_id: id,
  });
  return `https://www.google.com/maps/dir/?${query}`;
}

/** The delivery app to search. Change both lines to use a different one. */
export const DELIVERY_APP = {
  name: "Uber Eats",
  searchUrl: (text: string) => `https://www.ubereats.com/search?q=${encodeURIComponent(text)}`,
};

export const phoneUrl = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
