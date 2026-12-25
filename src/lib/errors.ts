import type { ApiError, ErrorCode } from "./schema/api";

/** An error whose message is safe and useful to show to the person. */
export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Place data must not be stored, so nothing along the way may cache it. */
export const freshJson = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** Known errors pass through. Anything else is logged and gets the fallback. */
export function errorResponse(err: unknown, fallback: AppError): Response {
  const known = err instanceof AppError ? err : fallback;
  if (known === fallback) console.error(`[${fallback.code}]`, err);
  const body: ApiError = { error: { code: known.code, message: known.message } };
  return freshJson(body, known.status);
}
