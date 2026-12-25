import { defineConfig, devices } from "@playwright/test";

const DEMO_PORT = 3100;
const REAL_PORT = 3101;
const phone = { ...devices["Pixel 7"], locale: "en-GH" };

/** Tests the production build: run `npm run build` first. */
const server = (port: number, env: Record<string, string>) => ({
  command: `npx next start -p ${port}`,
  url: `http://localhost:${port}`,
  env,
  // A leftover server would serve an old build, so fail instead of reusing it.
  reuseExistingServer: false,
});

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  timeout: 15_000,
  workers: 3,
  reporter: "list",
  use: { trace: "off" },
  projects: [
    { name: "demo", testMatch: "flow.spec.ts", use: { ...phone, baseURL: `http://localhost:${DEMO_PORT}` } },
    { name: "real", testMatch: "real.spec.ts", use: { ...phone, baseURL: `http://localhost:${REAL_PORT}` } },
  ],
  webServer: [
    server(DEMO_PORT, { ANTHROPIC_API_KEY: "", GOOGLE_PLACES_API_KEY: "" }),
    server(REAL_PORT, {
      ANTHROPIC_API_KEY: "fake",
      GOOGLE_PLACES_API_KEY: "fake",
      NODE_OPTIONS: "--import ./e2e/fake-apis.mjs",
    }),
  ],
});
