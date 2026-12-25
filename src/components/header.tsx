import Link from "next/link";
import { BackIcon } from "./icons";

export function Header({ back }: { back?: { href: string; label: string } }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 pt-4">
      {back ? (
        <Link href={back.href} className="-ml-2 inline-flex min-h-12 items-center gap-1 pr-3 font-semibold">
          <BackIcon />
          {back.label}
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
      <Link href="/" className="inline-flex min-h-12 items-center font-display text-lg font-extrabold">
        Aduanipa
      </Link>
    </header>
  );
}
