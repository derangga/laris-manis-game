import { expect, test } from "bun:test";
import tokens from "../../../design/tokens.json";
import { COLORS } from "./colors";
import type { Color, Drawing } from "./format";
import { badge } from "./badge";
import * as closed from "./closed";
import { bimo, tala } from "./cousin-poses";
import { avatar } from "./cousins";
import * as jar from "./jar";
import { logo } from "./logo";
import * as map from "./map";
import * as screenIcons from "./screen-icons";
import * as stages from "./stages";
import { confetti, star, starEmpty, starGold } from "./stars";
import * as turnPhone from "./turn-phone";
import { goodsPool } from "./goods";
import * as goods from "./goods";
import * as icons from "./icons";
import * as money from "./money";
import * as nenek from "./nenek";
import * as oyen from "./oyen";
import { eyes, faceCalm, faceHappy, faceSad, regulars } from "./regulars";
import * as scene from "./scene";
import * as opening from "./opening";
import * as road from "./opening-road";
import { toTile } from "./tile";

const drawings: Array<Drawing> = [
  ...[goods, icons, money, nenek, oyen, scene].flatMap((group) => Object.values(group)),
  eyes,
  faceCalm,
  faceSad,
  faceHappy,
  ...Object.values(regulars).flatMap((parts) => Object.values(parts)),
  // The screens' art.
  ...[closed, screenIcons, stages, turnPhone].flatMap((group) => Object.values(group)),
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
  map.mapBack,
  ...map.mapWalked,
  ...map.mapAhead,
  map.marketGate,
  map.mapFront,
  ...[bimo, tala].flatMap((parts) => Object.values(parts)),
  ...avatar("bimo"),
  ...avatar("tala"),
  // The opening's art.
  ...[opening.bimoPlain, opening.talaPlain].flatMap((parts) => Object.values(parts)),
  ...Object.values(road),
  opening.nenekTired,
  opening.nenekGive,
  opening.apron,
  opening.calculatorOff,
  opening.calculatorPool,
  opening.candy,
  opening.thoughtBubble(),
  opening.thoughtBubble(true),
];

const values = new Map(tokens.color.tokens.map((token) => [token.name, token.value]));
// Some tokens point at another one, as "{red}".
const resolve = (value: string): string =>
  value.startsWith("{") ? resolve(values.get(value.slice(1, -1))!) : value;

const names = (color: Color) => (typeof color === "string" ? color : color[0]);

test("every color name in the art is a token", () => {
  for (const { paths } of drawings) {
    for (const { fill, stroke } of paths) {
      const used: Color[] = [];
      if (stroke) used.push(stroke.color);
      if (typeof fill === "object" && "kind" in fill) used.push(...fill.stops.map(([, c]) => c));
      else if (fill) used.push(fill);
      for (const name of used.map(names)) expect(values.has(name)).toBe(true);
    }
  }
});

test("the color map matches the tokens", () => {
  for (const [name, value] of Object.entries(COLORS)) {
    expect(values.has(name)).toBe(true);
    expect<string>(value).toBe(resolve(values.get(name)!));
  }
});

test("toTile resolves names and multiplies opacity, also into an rgba token", () => {
  const tile = toTile({
    box: [0, 0, 1, 1],
    pivot: [0, 0],
    paths: [{ d: "M0 0H1V1Z", fill: ["ink", 0.5], stroke: { color: "red", width: 2 } }],
  });
  expect(tile.shapes).toEqual([
    { d: "M0 0H1V1Z", fill: "rgba(18, 54, 58, 0.5)", stroke: { color: "#d3322b", width: 2 } },
  ]);
  expect(toTile(goodsPool).shapes[0]!.fill).toMatchObject({
    stops: [
      [0, "rgba(104, 56, 0, 0.62)"],
      [1, "rgba(104, 56, 0, 0)"],
    ],
  });
});

test("Bimo and Tala have no apron in the opening", () => {
  for (const parts of [opening.bimoPlain, opening.talaPlain]) {
    for (const { paths } of [parts.body, parts.map])
      expect(
        paths.filter(({ fill, stroke }) => fill === "house-a-wall" || stroke?.color === "red"),
      ).toEqual([]);
  }
});
