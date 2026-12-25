import type { Clue } from "./schema/dish";

/** Lower-case, accent-free words, so "Café Müller's" equals "CAFE MULLERS". */
export function normalizeName(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\p{M}'’`]/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const containsWords = (haystack: string, needle: string) =>
  ` ${haystack} `.includes(` ${needle} `);

/**
 * The only route to naming an exact restaurant. The name must appear, word for
 * word, in text quoted from the photo or post. A name the model offers without
 * that text is dropped.
 */
export function findNamedRestaurant(
  clues: Clue[],
): { name: string; evidence: Clue } | null {
  for (const clue of clues) {
    if (!clue.restaurantName) continue;
    const name = normalizeName(clue.restaurantName);
    if (name.length >= 3 && containsWords(normalizeName(clue.text), name)) {
      return { name: clue.restaurantName, evidence: clue };
    }
  }
  return null;
}

/** True when either name contains the other as whole words. */
export function isSameRestaurant(a: string, b: string): boolean {
  const x = normalizeName(a);
  const y = normalizeName(b);
  if (x.length < 3 || y.length < 3) return false;
  return containsWords(x, y) || containsWords(y, x);
}
