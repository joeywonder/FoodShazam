import { expect, test as base, type Page } from "@playwright/test";
import sharp from "sharp";
import { makePhoto } from "./make-photo";

/** Each test looks like a separate visitor, so the rate limit doesn't leak across tests. */
const test = base.extend({
  extraHTTPHeaders: async ({}, provide, info) => {
    await provide({ "x-forwarded-for": `${info.testId}-${info.retry}` });
  },
});

let photo: Buffer;
test.beforeAll(async () => {
  photo = await makePhoto();
});

const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { name }).filter({ visible: true });

async function scan(page: Page, scenario = "confident", places = "normal") {
  await page.goto("/");
  await page.getByLabel("Scan result").selectOption(scenario);
  await page.getByLabel("Places result").selectOption(places);
  await page
    .getByTestId("upload-input")
    .setInputFiles({ name: "lunch.jpg", mimeType: "image/jpeg", buffer: photo });
}

async function searchCity(page: Page, city = "Accra") {
  await page.getByRole("link", { name: "Find places nearby" }).click();
  await page.getByLabel("Or enter a city").fill(city);
  await page.getByRole("button", { name: "Search" }).click();
}

test("photo to dish to places, with a manual city", async ({ page }) => {
  await scan(page);
  await expect(page.getByText("Looking at your photo")).toBeVisible();
  await expect(heading(page, "Jollof rice")).toBeVisible();
  await expect(page.getByText("If you have an allergy, ask the restaurant")).toBeVisible();
  await searchCity(page);
  await expect(heading(page, "Places likely to serve this")).toBeVisible();
  await expect(page.getByText("5 places around Accra")).toBeVisible();
  await expect(page.getByText("Rating unknown")).toBeVisible();
  await expect(page.getByText(/Your photo names/)).toHaveCount(0);
  await page.getByRole("button", { name: "3, Sample Grill" }).click();
  await expect(page.locator("#place-demo-3")).toHaveAttribute("data-selected", "true");
});

test("the phone removes GPS before uploading", async ({ page }) => {
  // Playwright can't read file parts of an upload, so copy the file in the page.
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = async (input, init) => {
      if (init?.body instanceof FormData) {
        const file = init.body.get("photo") as File;
        const bytes = new Uint8Array(await file.arrayBuffer());
        (window as unknown as { sent: number[] }).sent = Array.from(bytes);
      }
      return original(input, init);
    };
  });
  await scan(page);
  await expect(heading(page, "Jollof rice")).toBeVisible();
  const sent = Buffer.from(
    await page.evaluate(() => (window as unknown as { sent: number[] }).sent),
  );
  expect((await sharp(photo).metadata()).exif).toBeDefined();
  const uploaded = await sharp(sent).metadata();
  expect(uploaded.format).toBe("jpeg");
  expect(uploaded.exif).toBeUndefined();
});

test("location is asked for only on the places screen, then used", async ({ page, context }) => {
  await page.addInitScript(() => {
    const original = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
    navigator.geolocation.getCurrentPosition = (...args) => {
      document.documentElement.dataset.asked = "yes";
      original(...args);
    };
  });
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 5.603716, longitude: -0.186964 });
  await scan(page);
  await page.getByRole("link", { name: "Find places nearby" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-asked");
  const request = page.waitForRequest("**/api/places");
  await page.getByRole("button", { name: "Use my location" }).click();
  expect((await request).postDataJSON().location.coords).toEqual({ lat: 5.604, lng: -0.187 });
  await expect(page.getByText("5 places around your location")).toBeVisible();
});

test("denied location falls back to a city", async ({ page, context }) => {
  await context.clearPermissions();
  await scan(page);
  await page.getByRole("link", { name: "Find places nearby" }).click();
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByText("Location is turned off for this site")).toBeVisible();
  await page.getByLabel("Or enter a city").fill("Atlantis");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Demo mode only knows these cities")).toBeVisible();
});

test("an unsure match lets the person choose or type", async ({ page }) => {
  await scan(page, "unsure");
  await expect(heading(page, "Which of these is it?")).toBeVisible();
  await page.getByRole("button", { name: /Gallo pinto/ }).click();
  await expect(heading(page, "Gallo pinto")).toBeVisible();
  await expect(page.getByText("Unknown")).toBeVisible();
  await page.getByRole("button", { name: "Change dish" }).click();
  await page.getByLabel("None of these? Type the dish").fill("Red red");
  await page.getByRole("button", { name: "Use this" }).click();
  await expect(heading(page, "Red red")).toBeVisible();
  await searchCity(page);
  await expect(heading(page, "Where to eat Red red")).toBeVisible();
});

test("a confident match can be corrected", async ({ page }) => {
  await scan(page);
  await page.getByRole("button", { name: "Not the right dish?" }).click();
  await page.getByRole("button", { name: /Jambalaya/ }).click();
  await expect(heading(page, "Jambalaya")).toBeVisible();
});

test("several dishes: pick one, then go back for another", async ({ page }) => {
  await scan(page, "multiple");
  await expect(heading(page, "Which dish do you want?")).toBeVisible();
  await page.getByRole("button", { name: /Kelewele/ }).click();
  await expect(heading(page, "Kelewele")).toBeVisible();
  await page.getByRole("button", { name: "See the other dishes" }).click();
  await expect(heading(page, "Which dish do you want?")).toBeVisible();
});

test("a sign in the photo names the restaurant and is quoted", async ({ page }) => {
  await scan(page, "sign");
  await searchCity(page);
  await expect(heading(page, "Your photo names Demo Chop Bar")).toBeVisible();
  await expect(page.getByText("DEMO CHOP BAR: open daily")).toBeVisible();
  await expect(heading(page, "Places likely to serve this")).toBeVisible();
});

for (const [scenario, title] of [
  ["not_food", "No food in this photo"],
  ["blurry", "This photo is too blurry"],
] as const) {
  test(`${scenario} asks for another photo`, async ({ page }) => {
    await scan(page, scenario);
    await expect(heading(page, title)).toBeFocused();
    await expect(page.getByRole("button", { name: "Take another photo" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
  });
}

test("a failed scan keeps the photo and can be retried", async ({ page }) => {
  await scan(page, "failure");
  await expect(heading(page, "That scan didn’t work")).toBeVisible();
  await page.getByLabel("Scan result").selectOption("confident");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(heading(page, "Jollof rice")).toBeVisible();
});

test("a file that isn't a photo is explained", async ({ page }) => {
  await page.goto("/");
  await page
    .getByTestId("upload-input")
    .setInputFiles({ name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") });
  await expect(page.getByText("Use a JPEG, PNG or WebP photo")).toBeVisible();
});

test("a scan can be cancelled", async ({ page }) => {
  await scan(page);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(heading(page, "What’s on this plate?")).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page).toHaveURL("/");
});

test("no places and a places outage", async ({ page }) => {
  await scan(page, "confident", "none");
  await searchCity(page);
  await expect(heading(page, "Nowhere within 10 km for this dish")).toBeVisible();
  await scan(page, "confident", "failure");
  await searchCity(page);
  await expect(heading(page, "The search didn’t work")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("a place page shows what's known and what isn't", async ({ page }) => {
  await scan(page);
  await searchCity(page);
  await page.getByRole("link", { name: /Demo Chop Bar/ }).click();
  await expect(heading(page, "Demo Chop Bar")).toBeVisible();
  await expect(page.getByRole("link", { name: /^Call/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Get directions" })).toHaveCount(0);
  await page.getByRole("link", { name: "Places", exact: true }).click();
  await page.getByRole("link", { name: /Placeholder Canteen/ }).click();
  await expect(heading(page, "Placeholder Canteen")).toBeVisible();
  await expect(page.getByRole("link", { name: /^Call/ }).filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText("Unknown", { exact: true }).filter({ visible: true })).toHaveCount(4);
});

test("a place that doesn't exist is explained", async ({ page }) => {
  await page.goto("/place/no-such-place");
  await expect(heading(page, "We can’t show this place")).toBeVisible();
  await expect(page.getByText("no longer listed")).toBeVisible();
});

test("privacy and terms are public and link to Google's", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(heading(page, "Privacy")).toBeVisible();
  await expect(page.getByRole("link", { name: "Google Privacy Policy" })).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("link", { name: "Google Maps terms" })).toBeVisible();
});

test("opening a later screen directly sends you to the start", async ({ page }) => {
  await page.goto("/dish");
  await expect(heading(page, "No dish to show")).toBeVisible();
  await page.goto("/places");
  await expect(heading(page, "Choose a dish first")).toBeVisible();
});
