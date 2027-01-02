// Makes apps/web/src/title/village.webp and village-large.webp, the still picture that the title shows until 3D is ready.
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
const pictures = fileURLToPath(new URL("../../../../apps/web/src/title/", import.meta.url));
const folder = mkdtempSync(join(tmpdir(), "title-"));
const browser = await chromium.launch({ channel: "chromium", args: ["--mute-audio"] });
// Higher than a tablet, for a foldable phone. Other screens show less of the top and the bottom. Nobody moves with reduced motion, so this is
// also the first moment with motion.
const page = await browser.newPage({
  viewport: { width: 1688, height: 1477 },
  // The game draws 2 pixels per point at most.
  deviceScaleFactor: 2,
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
// For a phone, and for a tablet or a computer.
for (const [name, width] of [
  ["village", 2532],
  ["village-large", 3376],
]) {
  execFileSync("ffmpeg", [
    ...["-y", "-loglevel", "error", "-i", join(folder, "title.png")],
    ...["-vf", `scale=${width}:-1:flags=lanczos`, "-c:v", "libwebp", "-preset", "drawing"],
    ...["-quality", process.env.QUALITY ?? "45", "-compression_level", "6"],
    join(pictures, `${name}.webp`),
  ]);
}
rmSync(folder, { recursive: true });
