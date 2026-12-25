import { AppError } from "./errors";
import type { ApiError, PlaceResponse, PlacesResponse, ScanResponse } from "./schema/api";
import type { Clue } from "./schema/dish";
import type { LocationInput } from "./schema/place";

async function send<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (err) {
    if (init.signal?.aborted) throw err;
    throw new AppError("network", "You seem to be offline. Check your connection and try again.", 0);
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const error = (body as ApiError | null)?.error;
    throw new AppError(
      error?.code ?? "network",
      error?.message ?? "The server didn’t respond properly. Try again.",
      response.status,
    );
  }
  return body as T;
}

export function requestScan(photo: Blob, scenario: string, signal: AbortSignal) {
  const form = new FormData();
  form.set("photo", photo, "photo.jpg");
  form.set("scenario", scenario);
  return send<ScanResponse>("/api/scan", { method: "POST", body: form, signal });
}

export function requestPlaces(
  query: {
    dishName: string;
    location: LocationInput;
    wide: boolean;
    clues: Clue[];
    scenario: string;
  },
  signal: AbortSignal,
) {
  return send<PlacesResponse>("/api/places", {
    method: "POST",
    body: JSON.stringify(query),
    headers: { "content-type": "application/json" },
    signal,
  });
}

export const requestPlace = (id: string, signal: AbortSignal) =>
  send<PlaceResponse>(`/api/places/${encodeURIComponent(id)}`, { signal });

export const messageFor = (err: unknown) =>
  err instanceof AppError ? err.message : "Something unexpected happened. Try again.";
