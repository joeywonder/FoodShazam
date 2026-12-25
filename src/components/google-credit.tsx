import Image from "next/image";
import type { Attribution } from "@/lib/schema/place";
import logo from "./google-maps-logo.svg";

/**
 * Google requires its unmodified logo, 16 to 19 px high with clear space
 * around it, beside place data, plus any supplier it lists.
 */
export function GoogleCredit({ attributions = [] }: { attributions?: Attribution[] }) {
  const suppliers = new Map(attributions.map((a) => [a.provider, a]));
  return (
    <div className="flex flex-wrap items-center gap-x-3 text-sm text-[#5e5e5e]">
      <Image src={logo} alt="Google Maps" className="mt-2.5 mb-1.5 h-[18px] w-auto" />
      {[...suppliers.values()].map(({ provider, providerUri }) =>
        providerUri ? (
          <a
            key={provider}
            href={providerUri}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            {provider}
          </a>
        ) : (
          <span key={provider}>{provider}</span>
        ),
      )}
    </div>
  );
}
