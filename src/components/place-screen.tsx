"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { messageFor, requestPlace } from "@/lib/api-client";
import { DELIVERY_APP, directionsUrl, phoneUrl } from "@/lib/links";
import type { PlaceResponse } from "@/lib/schema/api";
import { Button, buttonClass } from "./button";
import { GoogleCredit } from "./google-credit";
import { Header } from "./header";
import { PlaceFacts } from "./place-facts";

const BACK = { href: "/places", label: "Places" };

export function PlaceScreen() {
  const { id } = useParams<{ id: string }>();
  return <PlaceLoader key={id} id={id} />;
}

export function PlaceLoading() {
  return (
    <>
      <div className="bg-plantain pb-24">
        <Header back={BACK} />
      </div>
      <main className="mx-auto w-full max-w-md flex-1 px-5 py-6">
        <p role="status" className="text-lg font-semibold">Loading this place</p>
        <div aria-hidden="true" className="mt-5 grid gap-3 motion-safe:animate-pulse">
          {[0, 1, 2].map((i) => <div key={i} className="h-13 rounded-full bg-steam" />)}
        </div>
      </main>
    </>
  );
}

function PlaceLoader({ id }: { id: string }) {
  const [data, setData] = useState<PlaceResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Loaded afresh on each visit: Google's rules don't allow keeping place data.
    const controller = new AbortController();
    requestPlace(id, controller.signal)
      .then(setData)
      .catch((err) => {
        if (!controller.signal.aborted) setError(messageFor(err));
      });
    return () => controller.abort();
  }, [id, attempt]);

  if (data) return <PlaceDetailsView {...data} />;
  if (!error) return <PlaceLoading />;
  return (
    <>
      <Header back={BACK} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-start justify-center gap-4 p-6">
        <h1 className="font-display text-2xl font-bold">We can’t show this place</h1>
        <p role="alert">{error}</p>
        <Button
          onClick={() => {
            setError(null);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </Button>
        <Link href="/places" className={buttonClass("quiet")}>Back to places</Link>
      </main>
    </>
  );
}

function PlaceDetailsView({ place, demo }: PlaceResponse) {
  const outside = { target: "_blank", rel: "noreferrer" };
  return (
    <>
      <div className="bg-plantain pb-6">
        <Header back={BACK} />
        <div className="mx-auto w-full max-w-md px-5 pt-3">
          <h1 className="mb-3 font-display text-2xl leading-tight font-extrabold break-words">
            {place.name}
          </h1>
          <PlaceFacts place={place} muted="text-shito" />
        </div>
      </div>
      <main className="mx-auto w-full max-w-md flex-1 px-5 py-6">
        {demo && (
          <p className="mb-4 text-sm text-husk">
            Demo place. It isn’t real, so there are no directions or delivery search.
          </p>
        )}
        {place.closure && (
          <p className="mb-4 rounded-2xl bg-steam p-4 font-semibold text-palm">
            {place.closure === "permanent"
              ? "This place has closed for good."
              : "This place is closed for now."}
          </p>
        )}
        <div className="grid gap-3">
          {!demo && (
            <a href={directionsUrl(place)} {...outside} className={buttonClass("primary")}>
              Get directions
            </a>
          )}
          {place.phone && (
            <a href={phoneUrl(place.phone)} className={buttonClass("secondary")}>
              Call {place.phone}
            </a>
          )}
          {place.website && (
            <a href={place.website} {...outside} className={buttonClass("secondary")}>
              Visit website
            </a>
          )}
          {!demo && (
            <a
              href={DELIVERY_APP.searchUrl(place.name)}
              {...outside}
              className={buttonClass("secondary")}
            >
              Search on {DELIVERY_APP.name}
            </a>
          )}
        </div>

        <dl className="mt-7 grid gap-5">
          <Detail label="Address">{place.address}</Detail>
          {!place.phone && <Detail label="Phone">{null}</Detail>}
          {!place.website && <Detail label="Website">{null}</Detail>}
          <Detail label="Hours this week">
            {place.hours && (
              <ul>
                {place.hours.map((line) => <li key={line} className="py-0.5">{line}</li>)}
              </ul>
            )}
          </Detail>
        </dl>
        <p className="mt-6 rounded-2xl bg-steam p-4">
          We haven’t checked the menu. Call ahead about the dish and any allergies.
        </p>
        {!demo && (
          <div className="mt-5">
            <GoogleCredit attributions={place.attributions} />
          </div>
        )}
      </main>
    </>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-husk">{label}</dt>
      <dd className={children ? "font-semibold" : "text-husk"}>{children || "Unknown"}</dd>
    </div>
  );
}
