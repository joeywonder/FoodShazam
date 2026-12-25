import type { Metadata } from "next";
import { Suspense } from "react";
import { PlaceLoading, PlaceScreen } from "@/components/place-screen";

export const metadata: Metadata = {
  title: "Place | Aduanipa",
  robots: { index: false },
};

export default function PlacePage() {
  return (
    <Suspense fallback={<PlaceLoading />}>
      <PlaceScreen />
    </Suspense>
  );
}
