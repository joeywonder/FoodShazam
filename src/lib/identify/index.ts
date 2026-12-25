import "server-only";
import { removeAllergenClaims } from "../allergens";
import { IdentificationSchema, type Identification } from "../schema/dish";
import { mockIdentifier } from "./mock";

/** Returns unknown on purpose: provider output is untrusted until validated. */
export type Identifier = (photo: Buffer, scenario?: string) => Promise<unknown>;

/** Phase 2 adds the Claude identifier here. */
const identifier: Identifier = mockIdentifier;

export async function identifyDish(
  photo: Buffer,
  scenario?: string,
): Promise<Identification> {
  const raw = await identifier(photo, scenario);
  return removeAllergenClaims(IdentificationSchema.parse(raw));
}
