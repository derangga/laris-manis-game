// Draws the two pictures of the bakery into tex/, as faces3.mjs draws those of the market:
//   node design/3d/warung-look-3/scripts/bakerytex.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("@playwright/test");
const font = readFileSync(new URL("../../../fonts/grandstander-latin-wght-normal.woff2", import.meta.url)).toString("base64");
const value = (t, c, d) => `<rect width="512" height="288" fill="${c}"/><rect x="16" y="16" width="480" height="256" rx="18" fill="none" stroke="#fff8e8" stroke-width="10"/><ellipse cx="256" cy="144" rx="142" ry="106" fill="#fff8e8"/><text x="256" y="202" font-size="164" text-anchor="middle" fill="${d}" font-family="G" font-weight="800">${t}</text>`;
const board = (t, c) => `<rect width="512" height="160" fill="#fff6e2"/><rect x="10" y="10" width="492" height="140" rx="16" fill="none" stroke="${c}" stroke-width="9"/><text x="256" y="110" font-size="84" text-anchor="middle" fill="${c}" font-family="G" font-weight="800">${t}</text>`;
const pages = [["bakery-uang50", 512, 288, value("50", "#5b9ee0", "#1d4d8f")], ["toko-sign", 512, 160, board("Toko Roti", "#c23a6e")]];
const b = await chromium.launch();
const p = await b.newPage();
for (const [n, w, h, s] of pages) {
  await p.setViewportSize({ width: w, height: h });
  await p.setContent(`<style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font});font-weight:100 900}body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${s}</svg>`);
  await p.evaluate(() => document.fonts.load("800 100px G"));
  await p.locator("svg").screenshot({ path: new URL(`tex/${n}.png`, import.meta.url).pathname, omitBackground: true });
}
await b.close();
