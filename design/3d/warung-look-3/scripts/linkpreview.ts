// Makes the link preview, 1200 x 630, and the icons of the game from the pictures of linkpreview.py.
// It needs ffmpeg. Run from the root of the repo:
//   bun design/3d/warung-look-3/scripts/linkpreview.ts /tmp/preview apps/web/public
// Without the second folder the files go beside the pictures, to look at first.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { logo } from "../../../../packages/art/src/logo";
import { toTile } from "../../../../packages/art/src/tile";

const [from, to = from] = process.argv.slice(2);
if (!from || !to) {
  throw new Error("Give the folder of linkpreview.py, and optionally apps/web/public");
}
mkdirSync(join(to, "icons"), { recursive: true });

const data = (type: string, file: string | URL) =>
  `data:${type};base64,${readFileSync(file).toString("base64")}`;
const font = new URL(
  "../../../../apps/web/public/fonts/grandstander-latin-wght-normal.woff2",
  import.meta.url,
);
// The ropes of the signs go on to the top of the picture.
const paths = toTile(logo).paths.map(({ d, fill, stroke, opacity }) => {
  const paint = typeof fill === "string" ? fill : "none";
  const line = stroke
    ? `stroke="${stroke.color}" stroke-width="${stroke.width}" stroke-linecap="${stroke.cap ?? "butt"}" stroke-linejoin="${stroke.join ?? "miter"}"`
    : "";
  return `<path d="${d.replaceAll("V-60", "V-600")}" fill="${paint}" opacity="${opacity ?? 1}" ${line}/>`;
});

const html = `<style>
  @font-face { font-family: Grandstander; src: url(${data("font/woff2", font)}); font-weight: 100 900; }
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  img { position: absolute; width: 1200px; height: 630px; }
  svg { position: absolute; left: 14px; top: 92px; width: 390px; height: 200px; overflow: visible; }
  p {
    position: absolute; left: 18px; top: 306px; box-sizing: border-box; width: 390px; margin: 0;
    padding: 14px 6px 10px; border: 4px solid #12363a; border-radius: 16px; background: #fff4dc;
    color: #12363a; font: 900 26px/1.3 Grandstander; text-align: center; transform: rotate(-1deg);
  }
</style>
<img src="${data("image/png", join(from, "preview.png"))}" alt="">
<svg viewBox="${logo.box.join(" ")}">${paths.join("")}</svg>
<p>Bantu Nenek jaga warung<br>sambil belajar berhitung.</p>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const shot = join(from, "composed.png");
await page.screenshot({ path: shot });
await browser.close();

const ffmpeg = (source: string, out: string, ...args: Array<string>) =>
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", source, ...args, out]);
// JPEG, as a PNG of a 3D picture is too large for chat apps.
ffmpeg(shot, join(to, "link-preview.jpg"), "-q:v", "4", "-pix_fmt", "yuvj444p");
for (const [name, source, size] of [
  ["icon-512", "icon", 512],
  ["icon-192", "icon", 192],
  ["apple-touch-icon", "icon", 180],
  ["favicon-48", "face", 48],
] as const) {
  // 256 colors: the game keeps the icons on the device.
  const colors = `scale=${size}:${size}:flags=lanczos,split[a][b];[a]palettegen=reserve_transparent=0[p];[b][p]paletteuse`;
  ffmpeg(join(from, `${source}.png`), join(to, "icons", `${name}.png`), "-vf", colors);
}
