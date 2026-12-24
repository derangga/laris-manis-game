import { expect, test } from "bun:test";
import tokens from "../../../design/tokens.json";
import { COLORS } from "./colors";
import type { Color, Drawing } from "./format";
import { goodsPool } from "./goods";
import * as goods from "./goods";
import * as icons from "./icons";
import * as money from "./money";
import * as nenek from "./nenek";
import * as oyen from "./oyen";
import { eyes, faceCalm, faceHappy, faceSad, regulars } from "./regulars";
import * as scene from "./scene";
import { toTile } from "./tile";

const drawings: Drawing[] = [
  ...[goods, icons, money, nenek, oyen, scene].flatMap((group) => Object.values(group)),
  eyes,
  faceCalm,
  faceSad,
  faceHappy,
  ...Object.values(regulars).flatMap((parts) => Object.values(parts)),
];

const values = new Map(tokens.color.tokens.map((token) => [token.name, token.value]));
// Some tokens point at another one, as "{red}".
const resolve = (value: string): string =>
  value.startsWith("{") ? resolve(values.get(value.slice(1, -1))!) : value;

const names = (color: Color) => (typeof color === "string" ? color : color[0]);

test("every color name in the art is a token", () => {
  for (const { paths } of drawings)
    for (const { fill, stroke } of paths) {
      const used: Color[] = [];
      if (stroke) used.push(stroke.color);
      if (typeof fill === "object" && "kind" in fill) used.push(...fill.stops.map(([, c]) => c));
      else if (fill) used.push(fill);
      for (const name of used.map(names)) expect(values.has(name)).toBe(true);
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
