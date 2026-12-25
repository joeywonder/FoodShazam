import { AppError, errorResponse, freshJson } from "@/lib/errors";
import { findPlaces } from "@/lib/places";
import { enforceRateLimit } from "@/lib/rate-limit";
import { PlacesRequestSchema } from "@/lib/schema/place";

/** POST rather than GET, so locations stay out of URLs and access logs. */
export async function POST(request: Request) {
  try {
    enforceRateLimit("places", request.headers);
    const parsed = PlacesRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      throw new AppError("bad_request", "Choose a dish and a location first.", 400);
    }
    return freshJson(await findPlaces(parsed.data));
  } catch (err) {
    return errorResponse(
      err,
      new AppError(
        "places_failed",
        "We couldn't search for places just now. Try again.",
        502,
      ),
    );
  }
}
