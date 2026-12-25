import { AppError } from "./errors";

const MAX_EDGE = 1600;

/**
 * Redraws the photo at a sensible size before upload. Drawing to a canvas keeps
 * only pixels, so GPS and other metadata never leave the phone.
 */
export async function preparePhoto(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    if (!blob) throw new Error("canvas returned no image");
    return blob;
  } catch {
    throw new AppError(
      "invalid_image",
      "This browser can’t open that file. Use a JPEG, PNG or WebP photo.",
      415,
    );
  }
}
