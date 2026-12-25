import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as scanRoute } from "@/app/api/scan/route";
import { GET as placeRoute } from "@/app/api/places/[id]/route";
import { POST as placesRoute } from "@/app/api/places/route";
import { ModelOutputSchema, toIdentification } from "@/lib/identify/model-output";
import { directionsUrl, phoneUrl } from "@/lib/links";
import { boxAround } from "@/lib/places/google";
import { makePhoto } from "../e2e/make-photo";

type Call = { url: string; method: string; headers: Headers; body: Record<string, unknown> | null };
let calls: Call[];

/** Answers outgoing requests in place of Claude and Google, and records them. */
function answerWith(reply: (call: Call) => { status?: number; body: unknown }) {
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const text = await request.text();
    const call = {
      url: request.url,
      method: request.method,
      headers: request.headers,
      body: text ? JSON.parse(text) : null,
    };
    calls.push(call);
    const { status = 200, body } = reply(call);
    return Response.json(body, { status });
  });
}

beforeEach(() => {
  calls = [];
  vi.stubEnv("ANTHROPIC_API_KEY", "test-claude-key");
  vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-google-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

let ip = 0;
const headers = () => ({ "x-forwarded-for": `provider-${ip++}` });

const waakye = {
  name: "Waakye",
  alternate_names: ["waakye", "Rice and beans"],
  cuisine: "Ghanaian",
  cultural_origin: "",
  description: "Rice and beans cooked with sorghum leaves.",
  confidence: 0.82,
  alternatives: [],
};
const output = (over: object = {}) =>
  ModelOutputSchema.parse({ photo: "food", dishes: [waakye], restaurant_clues: [], ...over });

describe("Claude identification", () => {
  const message = (text: string, stop_reason = "end_turn") => ({
    body: {
      id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6",
      content: text ? [{ type: "text", text }] : [], stop_reason, stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
    },
  });
  const scan = async () => {
    const form = new FormData();
    form.set("photo", new File([new Uint8Array(await makePhoto())], "a.jpg"));
    return scanRoute(new Request("http://test/api/scan", { method: "POST", body: form, headers: headers() }));
  };

  it("sends the cleaned photo with a schema and returns the dish", async () => {
    answerWith(() => message(JSON.stringify(output())));
    const body = await (await scan()).json();
    expect(body).toMatchObject({ demo: false, identification: { status: "dish", dish: { name: "Waakye" } } });

    const [call] = calls;
    expect(call.url).toMatch(/\/v1\/messages/);
    expect(call.headers.get("authorization")).toBe("Bearer test-claude-key");
    expect(call.headers.get("anthropic-beta")).toContain("server-side-fallback");
    expect(call.body).toMatchObject({
      model: "claude-opus-5-6",
      fallbacks: "default",
      output_config: { format: { type: "json_schema" } },
    });
    const { content } = (call.body!.messages as { content: { source?: { data: string } }[] }[])[0];
    const sent = Buffer.from(content[0].source!.data, "base64");
    expect(sent.subarray(0, 2)).toEqual(Buffer.from([0xff, 0xd8]));
    expect(sent.includes("TestPhone")).toBe(false);
  });

  it.each([
    ["a refusal", message("", "refusal")],
    ["a cut-off answer", message('{"photo":"fo', "max_tokens")],
    ["a schema failure", message("", "schema_enforcement_failed")],
    ["an answer in the wrong shape", message('{"photo":"food"}')],
    ["a bad key", { status: 401, body: { type: "error", error: { type: "authentication_error", message: "secret detail" } } }],
  ])("turns %s into a friendly error", async (_name, reply) => {
    answerWith(() => reply);
    const response = await scan();
    expect(response.status).toBe(502);
    const { error } = await response.json();
    expect(error.code).toBe("identify_failed");
    expect(error.message).not.toContain("secret");
  });

  it("tidies loose output instead of rejecting it", () => {
    const option = (name: string) => ({ name, cuisine: null, description: "" });
    const result = toIdentification(
      output({
        dishes: [{
          ...waakye,
          confidence: 1.4,
          description: "word ".repeat(100),
          alternatives: ["Waakye", "A", "a", "B", "C", "D"].map(option),
        }],
      }),
    );
    if (result.status !== "dish") throw new Error("expected one dish");
    expect(result.dish.confidence).toBe(1);
    expect(result.dish.culturalOrigin).toBeNull();
    expect(result.dish.alternateNames).toEqual(["Rice and beans"]);
    expect(result.dish.alternatives.map((a) => a.name)).toEqual(["A", "B", "C"]);
    expect(result.dish.description!.length).toBeLessThanOrEqual(300);
  });

  it("maps the other photo outcomes", () => {
    expect(toIdentification(output({ photo: "not_food", dishes: [] })).status).toBe("not_food");
    expect(toIdentification(output({ photo: "too_blurry", dishes: [] })).status).toBe("blurry");
    expect(toIdentification(output({ dishes: [waakye, { ...waakye, name: "Kelewele" }] })).status).toBe("multiple_dishes");
    expect(() => toIdentification(output({ dishes: [] }))).toThrow();
  });
});

describe("Google Places", () => {
  const accra = { id: "city_accra", location: { latitude: 5.6, longitude: -0.187 }, types: ["locality", "political"], formattedAddress: "Accra, Ghana" };
  const place = (over: object = {}) => ({
    id: "g-1", displayName: { text: "Real Place" }, location: { latitude: 5.61, longitude: -0.19 },
    rating: 4.2, priceLevel: "PRICE_LEVEL_MODERATE", currentOpeningHours: { openNow: true }, businessStatus: "OPERATIONAL", ...over,
  });
  const find = (body: object) =>
    placesRoute(new Request("http://test/api/places", {
      method: "POST", headers: headers(), body: JSON.stringify({ dishName: "Waakye", ...body }),
    }));
  const coords = { type: "coords", coords: { lat: 5.6, lng: -0.187 } };

  it("asks only for the fields it uses, inside the area", async () => {
    answerWith(() => ({ body: { places: [place()] } }));
    const response = await find({ location: coords });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      demo: false, radiusKm: 10, named: null,
      likely: [{ id: "g-1", rating: 4.2, priceLevel: 2, openNow: true }],
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].headers.get("x-goog-fieldmask")!.split(",").sort()).toEqual([
      "places.attributions", "places.businessStatus", "places.currentOpeningHours.openNow",
      "places.displayName", "places.id", "places.location", "places.priceLevel", "places.rating",
    ]);
    expect(calls[0].body).toMatchObject({ textQuery: "Waakye", pageSize: 10 });
    expect(calls[0].body).toHaveProperty("locationRestriction.rectangle.low.latitude");
  });

  it("keeps missing values unknown and drops closed-down places", async () => {
    answerWith(() => ({
      body: {
        places: [
          { id: "bare", displayName: { text: "Bare" }, location: { latitude: 5.6 } },
          place({ id: "gone", businessStatus: "CLOSED_PERMANENTLY" }),
          place({ id: "paused", businessStatus: "CLOSED_TEMPORARILY", currentOpeningHours: undefined }),
          { id: "nameless" },
        ],
      },
    }));
    const { likely } = await (await find({ location: coords })).json();
    expect(likely.map((p: { id: string }) => p.id)).toEqual(["bare", "paused"]);
    expect(likely[0]).toMatchObject({ rating: null, priceLevel: null, openNow: null });
    expect(likely[1].openNow).toBe(false);
  });

  it("treats no results as an empty list", async () => {
    answerWith(() => ({ body: {} }));
    expect((await (await find({ location: coords, wide: true })).json())).toMatchObject({ likely: [], radiusKm: 40 });
  });

  it("finds a city with the two cheapest calls", async () => {
    answerWith(({ url, body }) =>
      url.includes("searchText")
        ? { body: { places: body!.textQuery === "Accra" ? [{ id: "city_accra" }] : [place()] } }
        : { body: accra },
    );
    const body = await (await find({ location: { type: "city", city: "Accra" } })).json();
    expect(body.center).toEqual({ lat: 5.6, lng: -0.187, label: "Accra, Ghana" });
    expect(calls.map((c) => c.headers.get("x-goog-fieldmask"))).toEqual([
      "places.id", "id,location,types,formattedAddress", expect.stringContaining("places.rating"),
    ]);
  });

  it("rejects text that isn't a town or city", async () => {
    answerWith(({ url }) =>
      url.includes("searchText") ? { body: { places: [{ id: "shop_1" }] } } : { body: { ...accra, types: ["restaurant"] } },
    );
    const response = await find({ location: { type: "city", city: "Burger shop" } });
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("city_not_found");
  });

  it("looks up a restaurant named in the photo, once per place", async () => {
    answerWith(({ body }) => ({
      body: { places: body!.textQuery === "Auntie Muni" ? [place({ id: "muni", displayName: { text: "Auntie Muni Waakye" } }), place()] : [place()] },
    }));
    const clues = [{ type: "signage", text: "AUNTIE MUNI", restaurantName: "Auntie Muni" }];
    const body = await (await find({ location: coords, clues })).json();
    expect(calls).toHaveLength(2);
    expect(body.named.matches.map((p: { id: string }) => p.id)).toEqual(["muni"]);
    expect(body.likely.map((p: { id: string }) => p.id)).toEqual(["g-1"]);
  });

  it("hides Google's error text", async () => {
    answerWith(() => ({ status: 403, body: { error: { message: "key test-google-key blocked" } } }));
    const response = await find({ location: coords });
    expect(response.status).toBe(502);
    expect(JSON.stringify(await response.json())).not.toContain("google-key");
  });

  it("loads one place and ignores unsafe website links", async () => {
    answerWith(() => ({
      body: {
        ...place(), formattedAddress: "Osu, Accra", internationalPhoneNumber: "+233 30 000 0000",
        websiteUri: "javascript:alert(1)", attributions: [{ provider: "Supplier", providerUri: "https://supplier.example/" }],
      },
    }));
    const get = (id: string) =>
      placeRoute(new Request("http://test", { headers: headers() }), { params: Promise.resolve({ id }) });
    const body = await (await get("g-place-1")).json();
    expect(body.place).toMatchObject({
      address: "Osu, Accra", website: null, hours: null, attributions: [{ provider: "Supplier" }],
    });
    calls = [];
    expect((await get("../secret")).status).toBe(404);
    expect(calls).toHaveLength(0);
  });

  it("searches a correct box, including across the date line", () => {
    const box = boxAround({ lat: 0, lng: 0 }, 11.132);
    expect(box.low.latitude).toBeCloseTo(-0.1);
    expect(box.high.longitude).toBeCloseTo(0.1);
    const fiji = boxAround({ lat: -17, lng: 179.99 }, 10);
    expect(fiji.low.longitude).toBeGreaterThan(179);
    expect(fiji.high.longitude).toBeLessThan(-179);
  });
});

describe("outgoing links", () => {
  it("are built safely", () => {
    const url = new URL(directionsUrl({ id: "abc", name: "A & B", address: "Osu" }));
    expect(url.searchParams.get("destination")).toBe("A & B, Osu");
    expect(url.searchParams.get("destination_place_id")).toBe("abc");
    expect(phoneUrl("+233 (30) 123-456")).toBe("tel:+23330123456");
  });
});
