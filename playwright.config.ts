/// <reference types="bun" />
import { defineConfig, devices } from "@playwright/test";

// Not 5173, so a dev server or a preview that is running is never the one under test.
const PORT = 5184;
// A large phone held sideways, with touch.
const phone = { viewport: { width: 844, height: 390 }, hasTouch: true };

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], ...phone } },
    { name: "webkit", use: { ...devices["Desktop Safari"], ...phone } },
  ],
  // The production build in its own folder, so apps/web/dist stays as a developer left it.
  webServer: {
    cwd: "apps/web",
    command: `bunx vite build --outDir dist-e2e && bunx vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
    port: PORT,
    timeout: 120_000,
  },
});
