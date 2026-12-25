import { AppError, errorResponse, freshJson } from "@/lib/errors";
import { getPlace } from "@/lib/places";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET(request: Request, { params }: RouteContext<"/api/places/[id]">) {
  try {
    enforceRateLimit("place", request.headers);
    const { id } = await params;
    if (!/^[\w-]{5,300}$/.test(id)) {
      throw new AppError("place_not_found", "This place is no longer listed.", 404);
    }
    return freshJson(await getPlace(id));
  } catch (err) {
    return errorResponse(
      err,
      new AppError("places_failed", "We couldn’t load this place just now. Try again.", 502),
    );
  }
}
