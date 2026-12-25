import { connection } from "next/server";
import { Suspense } from "react";
import { DemoPanel } from "@/components/demo-panel";
import { HomeScreen } from "@/components/home-screen";
import { usesDemoPlaces, usesDemoScans } from "@/lib/config";

/** Decided per request, so the panel always matches the keys the server has. */
async function DemoSlot() {
  await connection();
  const scans = usesDemoScans();
  const places = usesDemoPlaces();
  return scans || places ? <DemoPanel scans={scans} places={places} /> : null;
}

export default function HomePage() {
  return (
    <HomeScreen
      demoPanel={
        <Suspense fallback={null}>
          <DemoSlot />
        </Suspense>
      }
    />
  );
}
