// Makes apps/web/src/title/village.webp, the still picture that the title shows until 3D is ready.
// Run it after a new model, or a change of the camera, the people or the light of the title. It
// needs ffmpeg, and the game on a local server:
//   bun run dev
//   bun design/3d/warung-look-3/scripts/title.mjs http://localhost:5173
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [base = "http://localhost:5173"] = process.argv.slice(2);
const picture = fileURLToPath(
  new URL("../../../../apps/web/src/title/village.webp", import.meta.url),
);
const folder = mkdtempSync(join(tmpdir(), "title-"));
const browser = await chromium.launch({ channel: "chromium" });
// Higher than a tablet, for a foldable phone. Other screens show less of the top and the bottom. Nobody moves with reduced motion, so this is
// also the first moment with motion.
const page = await browser.newPage({
  viewport: { width: 640, height: 560 },
  deviceScaleFactor: 4,
  reducedMotion: "reduce",
  serviceWorkers: "block",
});
await page.goto(base);
await page.locator(".village canvas").waitFor();
await page.addStyleTag({
  content: `body * { visibility: hidden; } .village canvas { visibility: visible; }
    .title-fade { animation: none; }`,
});
await page.waitForTimeout(500);
await page.screenshot({ path: join(folder, "title.png") });
await browser.close();
execFileSync("ffmpeg", [
  ...["-y", "-loglevel", "error", "-i", join(folder, "title.png")],
  ...["-vf", "scale=1280:-1:flags=lanczos", "-c:v", "libwebp", "-preset", "drawing"],
  ...["-quality", process.env.QUALITY ?? "45", "-compression_level", "6", picture],
]);
rmSync(folder, { recursive: true });
