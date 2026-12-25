/**
 * Loaded into the "real" test server with NODE_OPTIONS. It answers calls to
 * Claude and Google, so the tests run the real code without keys or cost.
 */
const realFetch = globalThis.fetch;

const dish = {
  photo: "food",
  dishes: [{
    name: "Waakye", alternate_names: [], cuisine: "Ghanaian", cultural_origin: "Northern Ghana",
    description: "Rice and beans cooked with sorghum leaves.", confidence: 0.9, alternatives: [],
  }],
  restaurant_clues: [],
};
const place = {
  id: "ChIJfake_place_1",
  displayName: { text: "Test Waakye Spot" },
  location: { latitude: 5.61, longitude: -0.19 },
  rating: 4.4,
  currentOpeningHours: { openNow: true, weekdayDescriptions: ["Monday: 7:00 AM – 2:00 PM"] },
  businessStatus: "OPERATIONAL",
  attributions: [{ provider: "Test Supplier", providerUri: "https://supplier.example/" }],
};

globalThis.fetch = async (input, init) => {
  const request = new Request(input, init);
  const url = new URL(request.url);
  if (url.pathname === "/v1/messages") {
    return Response.json({
      id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6",
      content: [{ type: "text", text: JSON.stringify(dish) }],
      stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 },
    });
  }
  if (url.hostname !== "places.googleapis.com") return realFetch(input, init);
  if (url.pathname.endsWith(":searchText")) {
    const body = await request.json();
    if (body.textQuery === "Tema") return Response.json({ places: [{ id: "city_tema" }] });
    // Nothing in the 10 km box, one place in the 40 km box.
    const { low, high } = body.locationRestriction.rectangle;
    return Response.json(high.latitude - low.latitude > 0.5 ? { places: [place] } : {});
  }
  if (url.pathname.endsWith("/city_tema")) {
    return Response.json({
      id: "city_tema", location: { latitude: 5.67, longitude: -0.017 },
      types: ["locality"], formattedAddress: "Tema, Ghana",
    });
  }
  return Response.json({ ...place, formattedAddress: "1 Test Road, Tema", internationalPhoneNumber: "+44 20 7946 0000" });
};
