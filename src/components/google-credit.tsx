import type { Attribution } from "@/lib/schema/place";

/**
 * Google requires its name beside place data, unaltered and untranslated, in
 * Roboto at 12 to 16 px, plus any supplier it lists.
 */
export function GoogleCredit({ attributions = [] }: { attributions?: Attribution[] }) {
  const suppliers = new Map(attributions.map((a) => [a.provider, a]));
  return (
    <p className="font-credit text-sm text-[#5e5e5e]">
      <span translate="no">Google Maps</span>
      {[...suppliers.values()].map(({ provider, providerUri }) => (
        <span key={provider}>
          {", "}
          {providerUri ? (
            <a href={providerUri} target="_blank" rel="noreferrer" className="underline">
              {provider}
            </a>
          ) : (
            provider
          )}
        </span>
      ))}
    </p>
  );
}
