import sharp from "sharp";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST as placesRoute } from "@/app/api/places/route";
import { POST as scanRoute } from "@/app/api/scan/route";
import { cleanPhoto } from "@/lib/clean-photo";
import { takeToken } from "@/lib/rate-limit";
import { makePhoto } from "../e2e/make-photo";

let photo: Buffer;
beforeAll(async () => {
  photo = await makePhoto();
  // Force demo mode, whatever keys this machine has.
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("GOOGLE_PLACES_API_KEY", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

let nextIp = 1;
const scanRequest = (file: Uint8Array | null, scenario = "confident", ip = `ip-${nextIp++}`) => {
  const form = new FormData();
  if (file) form.set("photo", new File([new Uint8Array(file)], "photo.jpg"));
  form.set("scenario", scenario);
  return new Request("http://test/api/scan", {
    method: "POST",
    body: form,
    headers: { "x-forwarded-for": ip },
  });
};
const placesRequest = (body: unknown) =>
  new Request("http://test/api/places", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "x-forwarded-for": `ip-${nextIp++}` },
  });
const code = async (r: Response) => [r.status, (await r.json()).error?.code];

describe("photo cleaning", () => {
  it("removes GPS and other metadata", async () => {
    const before = await sharp(photo).metadata();
    expect(before.exif?.toString("latin1")).toContain("TestPhone");
    const after = await sharp(await cleanPhoto(photo)).metadata();
    expect(after.exif).toBeUndefined();
    expect(after.format).toBe("jpeg");
  });
  it("rejects files that aren't photos", async () => {
    await expect(cleanPhoto(Buffer.from("<html>"))).rejects.toMatchObject({ code: "invalid_image" });
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>');
    await expect(cleanPhoto(svg)).rejects.toMatchObject({ code: "invalid_image" });
  });
});

describe("POST /api/scan", () => {
  it("returns a validated dish", async () => {
    const response = await scanRoute(scanRequest(photo));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      identification: { status: "dish", dish: { name: "Jollof rice" } },
    });
  });
  it("explains each failure without leaking details", async () => {
    expect(await code(await scanRoute(scanRequest(null)))).toEqual([400, "bad_request"]);
    expect(await code(await scanRoute(scanRequest(Buffer.from("nope"))))).toEqual([415, "invalid_image"]);
    expect(await code(await scanRoute(scanRequest(new Uint8Array(5_000_000))))).toEqual([413, "image_too_large"]);
    const down = await scanRoute(scanRequest(photo, "failure"));
    expect(down.status).toBe(502);
    expect(JSON.stringify(await down.json())).not.toContain("mock");
  });
  it("stops an address after 10 scans", async () => {
    for (let i = 0; i < 10; i++) {
      expect((await scanRoute(scanRequest(null, "confident", "busy"))).status).toBe(400);
    }
    expect(await code(await scanRoute(scanRequest(null, "confident", "busy")))).toEqual([429, "rate_limited"]);
  });
  it("lets an address back in once the window ends", () => {
    expect(takeToken("k", 1, 1000, 0)).toBe(true);
    expect(takeToken("k", 1, 1000, 999)).toBe(false);
    expect(takeToken("k", 1, 1000, 1000)).toBe(true);
  });
});

describe("POST /api/places", () => {
  const base = { dishName: "Jollof rice", location: { type: "city", city: "accra" } };
  const sign = { type: "signage", text: "DEMO CHOP BAR", restaurantName: "Demo Chop Bar" };

  it("keeps the provider's order and leaves unknown values null", async () => {
    const body = await (await placesRoute(placesRequest(base))).json();
    expect(body.named).toBeNull();
    expect(body.likely.map((p: { id: string }) => p.id)).toEqual(["demo-1", "demo-2", "demo-3", "demo-4", "demo-5"]);
    expect(body.likely[3]).toMatchObject({ rating: null, priceLevel: null, openNow: null });
  });
  it("separates a named restaurant and returns its evidence", async () => {
    const body = await (await placesRoute(placesRequest({ ...base, clues: [sign] }))).json();
    expect(body.named).toMatchObject({ evidence: { text: "DEMO CHOP BAR" }, matches: [{ id: "demo-1" }] });
    expect(body.likely).toHaveLength(4);
  });
  it("names nothing when the text doesn't back it up", async () => {
    const clues = [{ ...sign, text: "Open daily" }];
    const body = await (await placesRoute(placesRequest({ ...base, clues }))).json();
    expect(body.named).toBeNull();
  });
  it("handles bad input, unknown cities and outages", async () => {
    expect(await code(await placesRoute(placesRequest({})))).toEqual([400, "bad_request"]);
    const atlantis = { ...base, location: { type: "city", city: "Atlantis" } };
    expect(await code(await placesRoute(placesRequest(atlantis)))).toEqual([404, "city_not_found"]);
    expect(await code(await placesRoute(placesRequest({ ...base, scenario: "failure" })))).toEqual([502, "places_failed"]);
  });
});
