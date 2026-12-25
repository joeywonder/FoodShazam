"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { messageFor, requestPlaces } from "@/lib/api-client";
import { AppError } from "@/lib/errors";
import { dishStep } from "@/lib/flow";
import { coarsen, usesMiles } from "@/lib/geo";
import type { PlacesResponse } from "@/lib/schema/api";
import type { LocationInput } from "@/lib/schema/place";
import { Button, buttonClass } from "./button";
import { GoogleCredit } from "./google-credit";
import { Header } from "./header";
import { PinIcon } from "./icons";
import { PlaceCard } from "./place-card";
import { canShowMap, PlacesMap, type NumberedPlace } from "./places-map";
import { useScan } from "./scan-provider";

type SearchState =
  | { state: "ask"; notice?: string }
  | { state: "locating" }
  | { state: "loading" }
  | { state: "error"; message: string; retry: () => void }
  | { state: "done"; data: PlacesResponse; widen: () => void };

const CLUE_LABEL = {
  signage: "The sign in your photo says",
  caption: "The caption says",
  location_tag: "The location tag says",
};

export function PlacesScreen() {
  const { photoUrl, status, choice, clues, demo } = useScan();
  const current = dishStep(status.state === "done" ? status.result : null, choice);
  const dishName = current.step === "show" ? current.dish.name : null;

  if (!dishName) {
    return (
      <>
        <Header />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-start justify-center gap-4 p-6">
          <h1 className="font-display text-2xl font-bold">Choose a dish first</h1>
          <p>Scan a photo, and then you can look for places that serve it.</p>
          <Link href="/" className={buttonClass("primary")}>Scan a dish</Link>
        </main>
      </>
    );
  }
  // A new scan, dish or demo setting starts a fresh search.
  return (
    <PlacesSearch
      key={`${photoUrl}|${dishName}|${demo.places}`}
      dishName={dishName}
      clues={clues}
      scenario={demo.places}
    />
  );
}

function PlacesSearch({
  dishName,
  clues,
  scenario,
}: {
  dishName: string;
  clues: ReturnType<typeof useScan>["clues"];
  scenario: string;
}) {
  const [search, setSearch] = useState<SearchState>({ state: "ask" });
  const request = useRef<AbortController | null>(null);

  async function find(location: LocationInput, wide = false) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setSearch({ state: "loading" });
    try {
      const data = await requestPlaces(
        { dishName, location, wide, clues, scenario },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setSearch({ state: "done", data, widen: () => void find(location, true) });
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err instanceof AppError && err.code === "city_not_found") {
        setSearch({ state: "ask", notice: err.message });
      } else {
        setSearch({
          state: "error",
          message: messageFor(err),
          retry: () => void find(location, wide),
        });
      }
    }
  }

  function locate() {
    if (!navigator.geolocation) {
      setSearch({ state: "ask", notice: "This browser can’t share your location. Enter a city instead." });
      return;
    }
    setSearch({ state: "locating" });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        void find({
          type: "coords",
          coords: coarsen({ lat: coords.latitude, lng: coords.longitude }),
        }),
      (error) =>
        setSearch({
          state: "ask",
          notice:
            error.code === error.PERMISSION_DENIED
              ? "Location is turned off for this site. Enter a city instead."
              : "We couldn’t get your location. Enter a city, or try again.",
        }),
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }

  const wide = search.state === "done" || search.state === "loading";

  return (
    <>
      <div className="bg-plantain pb-6">
        <Header back={{ href: "/dish", label: "Dish" }} />
        <div className={`mx-auto w-full px-5 pt-3 ${wide ? "max-w-md lg:max-w-5xl" : "max-w-md"}`}>
          <h1 className="font-display text-2xl leading-tight font-extrabold break-words">
            Where to eat {dishName}
          </h1>
        </div>
      </div>
      <main className={`mx-auto w-full flex-1 px-5 py-6 ${wide ? "max-w-md lg:max-w-5xl" : "max-w-md"}`}>
        {(search.state === "ask" || search.state === "locating") && (
          <AskLocation
            notice={search.state === "ask" ? search.notice : undefined}
            locating={search.state === "locating"}
            onLocate={locate}
            onCity={(city) => void find({ type: "city", city })}
          />
        )}
        {search.state === "loading" && <LoadingPlaces />}
        {search.state === "error" && (
          <div role="alert">
            <h2 className="text-xl font-bold">The search didn’t work</h2>
            <p className="mt-2">{search.message}</p>
            <div className="mt-5 grid gap-3">
              <Button onClick={search.retry}>Try again</Button>
              <Button variant="secondary" onClick={() => setSearch({ state: "ask" })}>
                Change location
              </Button>
            </div>
          </div>
        )}
        {search.state === "done" && (
          <Results
            data={search.data}
            onWiden={search.data.radiusKm < 40 ? search.widen : undefined}
            onChangeLocation={() => setSearch({ state: "ask" })}
          />
        )}
      </main>
    </>
  );
}

function AskLocation({
  notice,
  locating,
  onLocate,
  onCity,
}: {
  notice?: string;
  locating: boolean;
  onLocate: () => void;
  onCity: (city: string) => void;
}) {
  const [city, setCity] = useState("");
  return (
    <div>
      <h2 className="text-xl font-bold">Where should we look?</h2>
      <div role="status">
        {notice && <p className="mt-3 rounded-2xl bg-steam p-4 font-semibold text-palm">{notice}</p>}
      </div>
      <Button className="mt-5 w-full" onClick={onLocate} disabled={locating}>
        <PinIcon />
        {locating ? "Finding you" : "Use my location"}
      </Button>
      <p className="mt-2 text-sm text-husk">
        We round it to about 100 metres, use it for this search and don’t save it.
      </p>
      <form
        className="mt-7"
        onSubmit={(event) => {
          event.preventDefault();
          if (city.trim().length >= 2) onCity(city.trim());
        }}
      >
        <label htmlFor="city" className="font-semibold">Or enter a city</label>
        <div className="mt-2 flex gap-2">
          <input
            id="city"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            autoComplete="address-level2"
            minLength={2}
            maxLength={100}
            required
            className="min-h-13 min-w-0 flex-1 rounded-full border-2 border-shito px-5"
          />
          <Button type="submit" variant="secondary">Search</Button>
        </div>
      </form>
    </div>
  );
}

function LoadingPlaces() {
  return (
    <div>
      <p role="status" className="text-lg font-semibold">Looking for places</p>
      <div aria-hidden="true" className="mt-5 grid gap-6 motion-safe:animate-pulse lg:grid-cols-2">
        <div className="h-72 rounded-2xl bg-steam" />
        <div className="grid content-start gap-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-2xl bg-steam" />)}
        </div>
      </div>
    </div>
  );
}

function Results({
  data,
  onWiden,
  onChangeLocation,
}: {
  data: PlacesResponse;
  onWiden?: () => void;
  onChangeLocation: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [miles] = useState(() => usesMiles(navigator.language));
  const { named, likely, center, demo, radiusKm } = data;
  const hasMap = canShowMap(demo);

  const numbered: NumberedPlace[] = [...(named?.matches ?? []), ...likely].map(
    (place, i) => ({ ...place, number: i + 1 }),
  );
  const matches = numbered.slice(0, named?.matches.length ?? 0);
  const others = numbered.slice(matches.length);

  const selectFromMap = (id: string) => {
    setSelectedId(id);
    document.getElementById(`place-${id}`)?.scrollIntoView({ block: "nearest" });
  };
  const list = (places: NumberedPlace[]) => (
    <ul className="mt-3 grid gap-3">
      {places.map((place) => (
        <li key={place.id}>
          <PlaceCard
            place={place}
            miles={miles}
            selected={place.id === selectedId}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p role="status">
          {numbered.length === 0
            ? "No places found"
            : `${numbered.length} ${numbered.length === 1 ? "place" : "places"} around ${center.label}`}
        </p>
        <Button variant="quiet" onClick={onChangeLocation}>Change location</Button>
      </div>

      {named && (
        <section aria-labelledby="named-heading" className="mt-3 mb-6 rounded-2xl border-2 border-leaf p-5">
          <h2 id="named-heading" className="text-xl font-bold">
            Your photo names {named.name}
          </h2>
          <p className="mt-2">
            {CLUE_LABEL[named.evidence.type]} <q className="font-semibold">{named.evidence.text}</q>.
          </p>
          <p className="mt-2">
            {matches.length === 0 && "We didn’t find a place with that name around here."}
            {matches.length === 1 && "One place around here has that name. Check it’s the same one."}
            {matches.length > 1 &&
              `${matches.length} places around here have that name, so we can’t tell which one it is.`}
          </p>
        </section>
      )}

      {numbered.length === 0 ? (
        <div className="mt-4 rounded-2xl bg-steam p-5">
          <h2 className="text-xl font-bold">Nowhere within {radiusKm} km for this dish</h2>
          <p className="mt-2">
            {onWiden
              ? "Look further away, or check that the dish is right."
              : "Try a bigger city close by, or check that the dish is right."}
          </p>
          <div className="mt-5 grid gap-3">
            {onWiden && <Button onClick={onWiden}>Look within 40 km</Button>}
            <Link href="/dish" className={buttonClass(onWiden ? "secondary" : "primary")}>
              Check the dish
            </Link>
          </div>
        </div>
      ) : (
        <div className={`mt-3 grid gap-6 lg:items-start ${hasMap ? "lg:grid-cols-2" : "lg:max-w-xl"}`}>
          {hasMap && (
            <div className="lg:sticky lg:top-6">
              <PlacesMap
                demo={demo}
                center={center}
                places={numbered}
                selectedId={selectedId}
                onSelect={selectFromMap}
              />
            </div>
          )}
          <div className="grid gap-7">
            {matches.length > 0 && (
              <section aria-labelledby="matches-heading">
                <h2 id="matches-heading" className="text-xl font-bold">Same name as in your photo</h2>
                {list(matches)}
              </section>
            )}
            {others.length > 0 && (
              <section aria-labelledby="likely-heading">
                <h2 id="likely-heading" className="text-xl font-bold">Places likely to serve this</h2>
                <p className="mt-1 text-husk">
                  We haven’t checked their menus. Call ahead to be sure.
                </p>
                {list(others)}
              </section>
            )}
            {!demo && <GoogleCredit attributions={numbered.flatMap((p) => p.attributions)} />}
          </div>
        </div>
      )}
    </>
  );
}
