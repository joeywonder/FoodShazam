"use client";

import { PLACES_SCENARIOS, SCAN_SCENARIOS } from "@/lib/scenarios";
import { useScan } from "./scan-provider";

const selectClass =
  "mt-1 min-h-12 w-full rounded-lg border-2 border-shito bg-white px-3 text-base";

/** Phase 1 only. Removed once real identification and places are connected. */
export function DemoPanel() {
  const { demo, setDemo } = useScan();
  return (
    <section aria-labelledby="demo-heading" className="rounded-2xl bg-white p-5">
      <h2 id="demo-heading" className="text-lg font-bold">Demo mode</h2>
      <p className="mt-1">
        The app can’t recognise your photo yet, and the restaurants are fake. Choose what
        should happen.
      </p>
      <div className="mt-4 grid gap-4">
        <label className="font-semibold">
          Scan result
          <select
            className={selectClass}
            value={demo.scan}
            onChange={(e) => setDemo({ ...demo, scan: e.target.value as typeof demo.scan })}
          >
            {Object.entries(SCAN_SCENARIOS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="font-semibold">
          Places result
          <select
            className={selectClass}
            value={demo.places}
            onChange={(e) => setDemo({ ...demo, places: e.target.value as typeof demo.places })}
          >
            {Object.entries(PLACES_SCENARIOS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
