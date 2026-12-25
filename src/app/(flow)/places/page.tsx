import type { Metadata } from "next";
import { PlacesScreen } from "@/components/places-screen";

export const metadata: Metadata = { title: "Places nearby | Aduanipa" };

export default function PlacesPage() {
  return <PlacesScreen />;
}
