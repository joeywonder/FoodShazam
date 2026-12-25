import Link from "next/link";
import { buttonClass } from "@/components/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-start justify-center gap-4 p-6">
      <h1 className="font-display text-2xl font-bold">This page doesn’t exist</h1>
      <Link href="/" className={buttonClass("primary")}>Scan a dish</Link>
    </main>
  );
}
