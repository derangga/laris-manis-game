import { expect, test } from "bun:test";
import tokens from "../../../design/tokens.json";
import { COLORS } from "./colors";
import { LATER_COLORS } from "./later-colors";
import { isColorName, isGradient } from "./format";
import type { Color, Drawing } from "./format";
import { badge } from "./badge";
import * as closed from "./closed";
import * as goods from "./goods";
import * as icons from "./icons";
import * as jar from "./jar";
import { logo } from "./logo";
import * as screenIcons from "./screen-icons";
import * as stages from "./stages";
import { confetti } from "./cheer";
import { star, starEmpty, starGold } from "./stars";
import * as opening from "./opening";
import { toTile } from "./tile";

const drawings: Array<Drawing> = [
  // The screens' art.
  ...[goods, icons, closed, screenIcons, stages].flatMap((group) => Object.values(group)),
  badge,
  logo,
  confetti,
  starGold,
  star(100),
  starEmpty(100),
  jar.jarPool,
  jar.jarBack,
  ...jar.jarCoins,
  jar.jarFront,
  // The opening's art.
  opening.candy,
  opening.thoughtBubble(),
  opening.thoughtBubble(true),
];

const values = new Map(tokens.color.tokens.map((token) => [token.name, token.value]));
// Some tokens point at another one, as "{red}".
const resolve = (value: string): string =>
  value.startsWith("{") ? resolve(values.get(value.slice(1, -1))!) : value;

const names = (color: Color) => (isColorName(color) ? color : color[0]);

test("World 1 uses only the colors of the first download", () => {
  for (const { paths } of drawings) {
    for (const { fill, stroke } of paths) {
      const used: Array<Color> = [];
      if (stroke) {
        used.push(stroke.color);
      }
      if (fill && isGradient(fill)) {
        used.push(...fill.stops.map(([, c]) => c));
      } else if (fill) {
        used.push(fill);
      }
      for (const name of used.map(names)) {
        expect(Object.hasOwn(COLORS, name)).toBe(true);
      }
    }
  }
});

test("the color map matches the tokens", () => {
  for (const [name, value] of Object.entries({ ...COLORS, ...LATER_COLORS })) {
    expect(values.has(name)).toBe(true);
    expect<string>(value).toBe(resolve(values.get(name)!));
  }
});

test("toTile resolves names and multiplies opacity, also into an rgba token", () => {
  const tile = toTile({
    box: [0, 0, 1, 1],
    paths: [{ d: "M0 0H1V1Z", fill: ["ink", 0.5], stroke: { color: "red", width: 2 } }],
  });
  expect(tile.paths).toEqual([
    { d: "M0 0H1V1Z", fill: "rgba(18, 54, 58, 0.5)", stroke: { color: "#d3322b", width: 2 } },
  ]);
  expect(toTile(jar.jarPool).paths[0]!.fill).toMatchObject({
    stops: [
      [0, "rgba(104, 56, 0, 0.62)"],
      [1, "rgba(104, 56, 0, 0)"],
    ],
  });
});
