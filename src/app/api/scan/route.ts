import { cleanPhoto, MAX_UPLOAD_BYTES } from "@/lib/clean-photo";
import { AppError, errorResponse } from "@/lib/errors";
import { identifyDish } from "@/lib/identify";
import { enforceRateLimit } from "@/lib/rate-limit";
import type { ScanResponse } from "@/lib/schema/api";

const tooLarge = () =>
  new AppError("image_too_large", "That photo is too large. Use one under 4 MB.", 413);

export async function POST(request: Request) {
  try {
    enforceRateLimit("scan", request.headers);
    // Refuse oversized bodies before reading them. Allow for form overhead.
    if (Number(request.headers.get("content-length")) > MAX_UPLOAD_BYTES + 10_000) {
      throw tooLarge();
    }

    const form = await request.formData().catch(() => null);
    const photo = form?.get("photo");
    if (!(photo instanceof File) || photo.size === 0) {
      throw new AppError("bad_request", "Add a photo first.", 400);
    }
    if (photo.size > MAX_UPLOAD_BYTES) throw tooLarge();

    const scenario = form?.get("scenario");
    const cleaned = await cleanPhoto(new Uint8Array(await photo.arrayBuffer()));
    const body: ScanResponse = {
      identification: await identifyDish(
        cleaned,
        typeof scenario === "string" ? scenario : undefined,
      ),
    };
    return Response.json(body);
  } catch (err) {
    return errorResponse(
      err,
      new AppError(
        "identify_failed",
        "We couldn't identify dishes just now. Your photo is still here, so try again.",
        502,
      ),
    );
  }
}
