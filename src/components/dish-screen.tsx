"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  dishStep,
  fromAlternative,
  fromDish,
  fromTypedName,
  NO_CHOICE,
  type ChosenDish,
} from "@/lib/flow";
import type { Dish } from "@/lib/schema/dish";
import { Button, buttonClass } from "./button";
import { Header } from "./header";
import { Plate } from "./plate";
import { useScan } from "./scan-provider";

export function DishScreen() {
  const { photoUrl, status, choice, setChoice } = useScan();
  const result = status.state === "done" ? status.result : null;
  const current = dishStep(result, choice);

  if (current.step === "none") {
    return (
      <>
        <Header />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-start justify-center gap-4 p-6">
          <h1 className="font-display text-2xl font-bold">No dish to show</h1>
          <p>Scan a photo first. Scans aren’t saved when you reload or close the page.</p>
          <Link href="/" className={buttonClass("primary")}>Scan a dish</Link>
        </main>
      </>
    );
  }

  return (
    <>
      <div className="bg-plantain pb-32">
        <Header back={{ href: "/", label: "New scan" }} />
      </div>
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-10">
        <Plate photoUrl={photoUrl} alt="Your photo" className="mx-auto -mt-28 w-full max-w-84" />
        {status.state === "done" && status.demo && (
          <p className="mt-5 text-center text-sm text-husk">
            Demo result. It isn’t based on your photo.
          </p>
        )}
        {/* The key remounts each step so its heading takes focus. */}
        {current.step === "pick-dish" && (
          <PickDish
            key="pick-dish"
            dishes={current.dishes}
            onPick={(candidate) => setChoice({ ...NO_CHOICE, candidate })}
          />
        )}
        {current.step === "pick-match" && (
          <PickMatch
            key="pick-match"
            dish={current.dish}
            rejected={choice.rejected}
            onPick={(chosen) => setChoice({ ...choice, chosen })}
          />
        )}
        {current.step === "show" && (
          <DishDetails
            key="show"
            dish={current.dish}
            onChange={() => setChoice({ ...choice, chosen: null, rejected: true })}
            onOtherDish={
              result?.status === "multiple_dishes" ? () => setChoice(NO_CHOICE) : undefined
            }
          />
        )}
      </main>
    </>
  );
}

function StepHeading({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <h1
      ref={ref}
      tabIndex={-1}
      className="mt-7 font-display text-3xl leading-tight font-extrabold break-words text-balance"
    >
      {children}
    </h1>
  );
}

function OptionButton({
  name,
  detail,
  onClick,
}: {
  name: string;
  detail: string | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-16 w-full rounded-2xl bg-steam px-5 py-4 text-left hover:bg-plantain"
    >
      <span className="block text-lg font-bold">{name}</span>
      {detail && <span className="mt-0.5 block text-husk">{detail}</span>}
    </button>
  );
}

function PickDish({ dishes, onPick }: { dishes: Dish[]; onPick: (dish: Dish) => void }) {
  return (
    <>
      <StepHeading>Which dish do you want?</StepHeading>
      <p className="mt-2">There are {dishes.length} dishes in this photo.</p>
      <ul className="mt-5 grid gap-3">
        {dishes.map((dish) => (
          <li key={dish.name}>
            <OptionButton name={dish.name} detail={dish.cuisine} onClick={() => onPick(dish)} />
          </li>
        ))}
      </ul>
    </>
  );
}

function PickMatch({
  dish,
  rejected,
  onPick,
}: {
  dish: Dish;
  rejected: boolean;
  onPick: (dish: ChosenDish) => void;
}) {
  const [typed, setTyped] = useState("");
  const name = typed.trim();
  return (
    <>
      <StepHeading>{rejected ? "What is it, then?" : "Which of these is it?"}</StepHeading>
      <p className="mt-2">
        {rejected
          ? "Pick the right dish, or type its name."
          : "This photo could be a few different dishes. Pick the closest."}
      </p>
      <ul className="mt-5 grid gap-3">
        <li>
          <OptionButton
            name={dish.name}
            detail={dish.description}
            onClick={() => onPick(fromDish(dish, "picked"))}
          />
        </li>
        {dish.alternatives.map((alternative) => (
          <li key={alternative.name}>
            <OptionButton
              name={alternative.name}
              detail={alternative.description}
              onClick={() => onPick(fromAlternative(alternative))}
            />
          </li>
        ))}
      </ul>
      <form
        className="mt-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (name) onPick(fromTypedName(name));
        }}
      >
        <label htmlFor="dish-name" className="font-semibold">None of these? Type the dish</label>
        <div className="mt-2 flex gap-2">
          <input
            id="dish-name"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            maxLength={80}
            required
            autoComplete="off"
            className="min-h-13 min-w-0 flex-1 rounded-full border-2 border-shito px-5"
          />
          <Button type="submit">Use this</Button>
        </div>
      </form>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex justify-between gap-6 border-t border-shito/15 py-3">
      <dt className="text-husk">{label}</dt>
      <dd className={`text-right ${value ? "font-semibold" : "text-husk"}`}>
        {value ?? "Unknown"}
      </dd>
    </div>
  );
}

function DishDetails({
  dish,
  onChange,
  onOtherDish,
}: {
  dish: ChosenDish;
  onChange: () => void;
  onOtherDish?: () => void;
}) {
  return (
    <>
      <StepHeading>{dish.name}</StepHeading>
      {dish.description && <p className="mt-3 text-lg leading-relaxed">{dish.description}</p>}
      <Link href="/places" className={buttonClass("primary", "mt-6 w-full")}>
        Find places nearby
      </Link>
      <dl className="mt-7">
        <Fact label="Cuisine" value={dish.cuisine} />
        <Fact label="Origin" value={dish.culturalOrigin} />
        {dish.alternateNames.length > 0 && (
          <Fact label="Also called" value={dish.alternateNames.join(", ")} />
        )}
      </dl>
      <p className="mt-3 rounded-2xl bg-steam p-4">
        A photo can’t show every ingredient. If you have an allergy, ask the restaurant.
      </p>
      <div className="mt-3 flex flex-wrap gap-x-4">
        <Button variant="quiet" onClick={onChange}>
          {dish.source === "matched" ? "Not the right dish?" : "Change dish"}
        </Button>
        {onOtherDish && (
          <Button variant="quiet" onClick={onOtherDish}>See the other dishes</Button>
        )}
      </div>
    </>
  );
}
