// Draws the sign of 6-4 into tex/, as bakerytex.mjs draws that of the bakery:
//   node design/3d/warung-look-3/scripts/branchtex.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("@playwright/test");
const font = readFileSync(new URL("../../../fonts/grandstander-latin-wght-normal.woff2", import.meta.url)).toString("base64");
// CLOTHS in branch3.py holds the box over each word: a word that moves needs both.
const word = (t, x, y, w) => `<text x="${x}" y="${y}" font-size="76" text-anchor="middle" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="#ffd34d" stroke="#3a1c08" stroke-width="2" font-family="G" font-weight="800">${t}</text>`;
const s = `<rect width="512" height="170" fill="#5a2f14"/><rect x="7" y="7" width="498" height="156" rx="16" fill="none" stroke="#f4c23a" stroke-width="6"/>${word("Laris", 150, 74, 176)}${word("Manis", 362, 74, 176)}${word("Jakarta", 256, 144, 250)}`;
const b = await chromium.launch();
const p = await b.newPage();
await p.setViewportSize({ width: 512, height: 170 });
await p.setContent(`<style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font});font-weight:100 900}body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="512" height="170">${s}</svg>`);
await p.evaluate(() => document.fonts.load("800 100px G"));
await p.locator("svg").screenshot({ path: new URL("tex/jakarta-sign.png", import.meta.url).pathname });
await b.close();
