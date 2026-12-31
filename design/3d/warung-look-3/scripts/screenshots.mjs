// Makes apps/web/public/screenshots, the title and a shift for the install dialog of Chrome and for
// tentang.html. Run it after a change to how either screen looks. It needs ffmpeg, and the game on a
// local server:
//   bun run dev
//   bun design/3d/warung-look-3/scripts/screenshots.mjs http://localhost:5173
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [base = "http://localhost:5173", out] = process.argv.slice(2);
const pictures =
  out ?? fileURLToPath(new URL("../../../../apps/web/public/screenshots/", import.meta.url));
const folder = mkdtempSync(join(tmpdir(), "screenshots-"));
const browser = await chromium.launch({ channel: "chromium", args: ["--mute-audio"] });
for (const [name, path] of [
  ["title", "/"],
  ["shift", "/dev/shift?stage=1-3&seed=42"],
]) {
  // The size that manifest.webmanifest gives: a wide phone at 2 pixels per point.
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 2,
    serviceWorkers: "block",
  });
  await page.goto(new URL(path, base).href);
  await page.locator(".village canvas, .shift-fit canvas").waitFor();
  // Past the entrances: the title's fade, and the first customer's way to the counter.
  await page.waitForTimeout(4000);
  if (name === "shift") {
    // With the prices shown, the register has a sum to read.
    const hidden = page.getByRole("button", { name: /^Lihat harga / });
    for (let left = await hidden.count(); left > 0; left--) {
      await hidden.first().click();
      await page.waitForTimeout(500);
    }
    await page.mouse.move(0, 0);
    await page.waitForTimeout(1000);
  }
  const shot = join(folder, `${name}.png`);
  await page.screenshot({ path: shot });
  await page.close();
  // 256 colors, as these are not photos and the file is sent to every installer.
  execFileSync("ffmpeg", [
    ...["-y", "-loglevel", "error", "-i", shot],
    ...["-vf", "split[a][b];[a]palettegen[p];[b][p]paletteuse", join(pictures, `${name}.png`)],
  ]);
}
await browser.close();
rmSync(folder, { recursive: true });
