"use client";

import { Button } from "@/components/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-start justify-center gap-4 p-6">
      <h1 className="font-display text-2xl font-bold">This screen stopped working</h1>
      <p>Reload it. If that doesn’t help, start a new scan from the home screen.</p>
      <Button onClick={reset}>Reload screen</Button>
    </main>
  );
}
