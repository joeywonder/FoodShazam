import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  timeout: 15_000,
  workers: 3,
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "off", locale: "en-GH" },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"], locale: "en-GH" } }],
  // Tests the production build: run `npm run build` first.
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    // A leftover server would serve an old build, so fail instead of reusing it.
    reuseExistingServer: false,
  },
});
