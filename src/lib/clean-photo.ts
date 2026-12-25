import "server-only";
import sharp from "sharp";
import { AppError } from "./errors";

/** Vercel rejects request bodies over 4.5 MB, so stop a little short of that. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_EDGE = 1600;
const FORMATS = new Set(["jpeg", "png", "webp"]);

/**
 * Decodes and re-encodes the photo. sharp drops all metadata (GPS included)
 * unless told to keep it. The browser does this too, but the server can't rely
 * on that. Reading the real format also rejects files with a false extension.
 */
export async function cleanPhoto(input: Uint8Array): Promise<Buffer> {
  try {
    const image = sharp(input, { limitInputPixels: 50_000_000 });
    const { format } = await image.metadata();
    if (!FORMATS.has(format)) throw new Error(`unsupported format: ${format}`);
    return await image
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#fff" })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    throw new AppError(
      "invalid_image",
      "We couldn't open that file. Use a JPEG, PNG or WebP photo.",
      415,
    );
  }
}
