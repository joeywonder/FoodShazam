import { expect, test } from "@playwright/test";
import { makePhoto } from "./make-photo";

test("with keys set: scan, widen the search, open a place", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "What’s on this plate?" })).toBeVisible();
  await expect(page.getByText("Demo mode")).toHaveCount(0);

  await page
    .getByTestId("upload-input")
    .setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: await makePhoto() });
  await expect(page.getByRole("heading", { name: "Waakye" })).toBeVisible();
  await expect(page.getByText("Demo result")).toHaveCount(0);

  await page.getByRole("link", { name: "Find places nearby" }).click();
  await page.getByLabel("Or enter a city").fill("Tema");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("heading", { name: "Nowhere within 10 km for this dish" })).toBeVisible();
  await page.getByRole("button", { name: "Look within 40 km" }).click();
  await expect(page.getByText("1 place around Tema, Ghana")).toBeVisible();

  // No map key in tests: Google's data must not appear on the drawn map.
  await expect(page.getByText("Demo map")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Google Maps" })).toBeVisible();
  await expect(page.getByText("Price unknown")).toBeVisible();

  // Going back to the list must not pay for the search again.
  let searches = 0;
  page.on("request", (r) => (searches += r.url().endsWith("/api/places") ? 1 : 0));
  await page.getByRole("link", { name: /Test Waakye Spot/ }).click();
  await expect(page.getByRole("heading", { name: "Test Waakye Spot" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Get directions" })).toHaveAttribute(
    "href",
    /google\.com\/maps\/dir\/.*destination_place_id=ChIJfake_place_1/,
  );
  await expect(page.getByRole("link", { name: /^Call/ })).toHaveAttribute("href", "tel:+442079460000");
  await expect(page.getByRole("link", { name: "Search on Uber Eats" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Visit website" })).toHaveCount(0);

  await page.getByRole("link", { name: "Places", exact: true }).click();
  await expect(page.getByText("1 place around Tema, Ghana")).toBeVisible();
  expect(searches).toBe(0);
});
