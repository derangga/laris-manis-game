// Writes the pictures and the sounds of the game that the video uses into media/.
//   cd promo && bun scripts/assets.ts
import { logo } from "../../packages/art/src/logo";
import { toTile } from "../../packages/art/src/tile";
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import "../../apps/web/src/sound/branch";
import { renderEffect } from "../../apps/web/src/sound/effects";
import type { EffectId } from "../../apps/web/src/sound/effects";
import { SAMPLE_RATE } from "../../apps/web/src/sound/zzfx";

const web = new URL("../../apps/web/src/", import.meta.url).pathname;
const art = {
  queue: "opening/story-2-large",
  help: "opening/story-3-large",
};
for (const [name, file] of Object.entries(art)) {
  // As large as a tall video needs for a slow move in.
  execFileSync("ffmpeg", [
    ...["-y", "-v", "error", "-i", `${web}${file}.webp`, "-vf", "scale=2430:-2"],
    ...["-q:v", "2", "-pix_fmt", "yuvj444p", `media/${name}.jpg`],
  ]);
}

// The two signs of the logo move apart, so each is a picture of its own. The blue one has the first
// five shapes, and its letters and its sweet come after the red board.
const shapes = toTile(logo).paths;
const red = shapes.findIndex((_, at) => logo.paths[at]?.fill === "red");
const blueEnds = logo.paths.findLastIndex(({ stroke }) => stroke?.color === "cream") + 1;
const nails = logo.paths.findIndex(({ stroke }) => stroke?.join === "round" && stroke.width === 11);
const signs = {
  "logo-laris": [...shapes.slice(red, nails), ...shapes.slice(blueEnds)],
  "logo-manis": [...shapes.slice(0, red), ...shapes.slice(nails, blueEnds)],
};
const browser = await chromium.launch();
for (const [name, paths] of Object.entries(signs)) {
  const [x, y, width, height] = logo.box;
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
  const drawn = paths.map(({ d, fill, opacity, stroke }) => {
    if (fill && typeof fill !== "string") {
      throw new Error(`${name} has a gradient, which this does not draw`);
    }
    const line = stroke
      ? `stroke="${stroke.color}" stroke-width="${stroke.width}" stroke-linecap="${stroke.cap ?? "butt"}" stroke-linejoin="${stroke.join ?? "miter"}"`
      : "";
    return `<path d="${d}" fill="${fill ?? "none"}" opacity="${opacity ?? 1}" ${line}/>`;
  });
  // The videos draw it 800 to 980 wide. fframes sometimes fades a picture that it draws at less than
  // half its size, so it must stay below 1600.
  const wide = 1200;
  await page.setContent(
    `<style>body{margin:0}</style><svg viewBox="${x} ${y} ${width} ${height}" width="${wide}" height="${(wide * height) / width}" style="display:block">${drawn.join("")}</svg>`,
  );
  await page.locator("svg").screenshot({ path: `media/${name}.png`, omitBackground: true });
  await page.close();
}
await browser.close();

// 16 bits, one channel.
function wav(samples: Float32Array) {
  const file = Buffer.alloc(44 + samples.length * 2);
  file.write("RIFF", 0);
  file.writeUInt32LE(36 + samples.length * 2, 4);
  file.write("WAVEfmt ", 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(SAMPLE_RATE, 24);
  file.writeUInt32LE(SAMPLE_RATE * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36);
  file.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, at) =>
    file.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32767), 44 + at * 2),
  );
  return file;
}
// The star is higher each time, as in the game: C, E, G.
const higher = (samples: Float32Array, rate: number) =>
  Float32Array.from(
    { length: Math.floor(samples.length / rate) },
    (_, at) => samples[Math.floor(at * rate)]!,
  );
const SOUNDS: Array<EffectId> = [
  ...(["key", "price", "right", "again", "bag", "money", "coin", "hello", "bye", "meow"] as const),
  ...(["gold", "tray", "box", "scan", "cloth"] as const),
];
for (const id of SOUNDS) {
  writeFileSync(`media/${id}.wav`, wav(renderEffect(id)));
}
for (const [at, rate] of [1, 1.26, 1.5].entries()) {
  writeFileSync(`media/star-${at + 1}.wav`, wav(higher(renderEffect("star"), rate)));
}
