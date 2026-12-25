import "server-only";
import { removeAllergenClaims } from "../allergens";
import { usesDemoScans } from "../config";
import type { ScanResponse } from "../schema/api";
import { IdentificationSchema } from "../schema/dish";
import { claudeIdentifier } from "./claude";
import { mockIdentifier } from "./mock";

/** Returns unknown on purpose: provider output is untrusted until validated. */
export type Identifier = (photo: Buffer, scenario?: string) => Promise<unknown>;

export async function identifyDish(
  photo: Buffer,
  scenario?: string,
): Promise<ScanResponse> {
  const demo = usesDemoScans();
  const raw = await (demo ? mockIdentifier : claudeIdentifier)(photo, scenario);
  return {
    identification: removeAllergenClaims(IdentificationSchema.parse(raw)),
    demo,
  };
}
