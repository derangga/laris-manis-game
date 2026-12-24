// The four pictures of OpeningScreen without their words, dots and buttons.
import { bimo, tala } from "@laris/art/cousin-poses";
import type { Drawing } from "@laris/art/format";
import { egg } from "@laris/art/goods";
import { nenek } from "@laris/art/nenek";
import {
  bimoPlain,
  calculatorOff,
  calculatorPool,
  candy,
  nenekGive,
  nenekTired,
  talaPlain,
  thoughtBubble,
} from "@laris/art/opening";
import { farQueue, road } from "@laris/art/opening-road";
import { eyes, faceCalm, faceSad, regulars } from "@laris/art/regulars";
import { eyeLayer } from "../title/eyes";
import { at, fill } from "../ui/layers";
import type { Layer } from "../ui/layers";
import { NARROW, WIDE } from "../ui/screen";
import { shop } from "../ui/shop";

export type Picture = 1 | 2 | 3 | 4;

// What a screen writes to the DOM on top of the art, centered on `x`.
export type Text = {
  readonly text: string;
  readonly x: number;
  readonly top: number;
  readonly size: number;
};

type Who = "bimo" | "tala";

// One child from back to front. All but the arms breathes, as Cousin of the mockup.
function cousinParts(
  who: Who,
  mood: "calm" | "happy" | "determined",
  cheering: boolean,
  body: Drawing,
) {
  const parts = who === "bimo" ? bimo : tala;
  const behind = who === "bimo" ? [bimo.cheerLeft, bimo.cheerRight] : [tala.cheerRight];
  const front = who === "bimo" ? [] : [tala.cheerHold];
  return {
    behind: cheering ? behind : [],
    body,
    eyes: parts.eyes,
    face: [parts.cover, parts[mood], ...(who === "tala" ? [tala.pencil] : [])],
    front: cheering ? front : [parts.restLeft, parts.restRight],
  };
}

export function cousin(
  who: Who,
  mood: "calm" | "happy" | "determined",
  cheering = false,
  body: Drawing = (who === "bimo" ? bimo : tala).body,
) {
  const parts = cousinParts(who, mood, cheering, body);
  return [...parts.behind, parts.body, parts.eyes, ...parts.face, ...parts.front];
}

export const PLAIN = { bimo: bimoPlain, tala: talaPlain };
export const calculator = [calculatorPool, calculatorOff];

// Nenek's sum with its bubble's top left at (left, top), as ThoughtBubble of the mockup.
export function sum(
  left: number,
  top: number,
  small: boolean,
): { layers: Array<Layer>; texts: Array<Text> } {
  const [icon, size] = small ? [28, 24] : [34, 30];
  const [eggX, eggY, candyX, candyY, ...centers] = small
    ? [16, 15, 90, 20, 55, 75.7, 129, 149.3, 175.6]
    : [21, 16, 110.1, 22.2, 67.7, 92.8, 156.6, 181.3, 210.6];
  // Where the mockup's 62 x 70 view of the egg and 78 wide view of the candy start.
  const eggScale = icon / 70;
  const candyScale = icon / 78;
  return {
    layers: [
      at([thoughtBubble(small)], left, top),
      at(
        [egg],
        left + eggX + (icon - 62 * eggScale) / 2 - 8 * eggScale,
        top + eggY - 8 * eggScale,
        eggScale,
      ),
      at([candy], left + candyX, top + candyY - 6 * candyScale, candyScale),
    ],
    texts: ["3", "+", "2", "=", "5"].map((text, i) => ({
      text,
      x: left + centers[i]!,
      top: top + (small ? 12 : 16),
      size: i % 2 ? 24 : size,
    })),
  };
}

// The road or the warung, over the whole view. `lift` raises the counter, and the road stays
// `design` high on the bottom, with its own sky reaching above it.
export function backdrop(
  picture: Picture,
  { width, height, wide }: { width: number; height: number; wide: boolean },
  lift = 0,
  design = height,
): Array<Layer> {
  if (picture !== 1) {
    return shop(width, height, 90 + lift, false);
  }
  const crop = wide ? "xMidYMax slice" : "xMaxYMax slice";
  return [fill([road], [0, height - design, width, design], crop)];
}

// Each character starts breathing at its own moment (rules: Motion).
const breathing = (layer: Layer, beat: number): Layer => ({
  ...layer,
  class: `lm-breathe opening-beat-${beat}`,
});

// A person who breathes and blinks, from back to front, with their 0, 0 at (x, y).
function alive(
  under: ReadonlyArray<Drawing>,
  eyesOfThem: Drawing,
  over: ReadonlyArray<Drawing>,
  [x, y, scale]: readonly [number, number, number],
  beat: number,
): Array<Layer> {
  return [
    breathing(at(under, x, y, scale), beat),
    { ...eyeLayer(eyesOfThem, x, y, scale), class: `blink eyes-breathe opening-beat-${beat}` },
    breathing(at(over, x, y, scale), beat),
  ];
}

// The `map` pose is one drawing, so its two eyes and their two glints are taken out of it.
function blinking(map: Drawing, x: number, y: number, scale: number): Array<Layer> {
  const first = map.paths.findIndex(({ fill }) => fill === "face-eye");
  const slice = (from: number, to?: number) => ({ ...map, paths: map.paths.slice(from, to) });
  return [
    at([slice(0, first)], x, y, scale),
    eyeLayer(slice(first, first + 4), x, y, scale),
    at([slice(first + 4)], x, y, scale),
  ];
}

// Who and what is in the picture, on the approved phone of its width.
export function figures(
  picture: Picture,
  wide: boolean,
): { layers: Array<Layer>; texts: Array<Text> } {
  const { height } = wide ? WIDE : NARROW;
  // `bottom` is the distance from the screen's bottom, as the mockup places its parts.
  const child = (who: Who, left: number, size: number, beat: number, cheering = false) => {
    const parts = cousinParts(who, "happy", cheering, PLAIN[who].body);
    const spot = [left, height - 90 - size * 1.25, size / 160] as const;
    return [
      ...(parts.behind.length ? [at(parts.behind, ...spot)] : []),
      ...alive([parts.body], parts.eyes, parts.face, spot, beat),
      ...(parts.front.length ? [at(parts.front, ...spot)] : []),
    ];
  };
  const walking = (who: Who, left: number, bottom: number, size: number) =>
    blinking(
      PLAIN[who].map,
      left,
      height - bottom - Math.round(size * 1.775) + (24 * size) / 160,
      size / 160,
    );
  const grandma = (drawing: Drawing, left: number, size: number) =>
    breathing(at([drawing], left, height - 90 - size * 1.3, size / 100), 0);
  const customer = (
    look: "kid" | "bapak" | "ibu",
    face: Drawing,
    left: number,
    size: number,
    beat: number,
  ) => {
    const { torso, head, cover, restLeft, restRight } = regulars[look];
    const spot = [left, height - 90 - size * 1.25, size / 160] as const;
    return [
      ...alive([torso, head], eyes, [face, cover], spot, beat),
      // Only her hands show between the others.
      ...(look === "ibu" ? [at([restLeft, restRight], ...spot)] : []),
    ];
  };
  const calculatorAt = (left: number) => {
    const size = wide ? 64 : 54;
    return at(calculator, left, height - 24 - size * 1.3, size / 92);
  };

  if (picture === 1) {
    return {
      layers: [
        ...walking("tala", wide ? 214 : 128, wide ? 48 : 46, wide ? 96 : 86),
        ...walking("bimo", wide ? 330 : 226, wide ? 40 : 38, wide ? 96 : 86),
      ],
      texts: [],
    };
  }

  if (picture === 2) {
    return {
      layers: [
        at([farQueue], wide ? 420 : 322, height - (wide ? 200 : 175), wide ? 1 : 92 / 120),
        ...customer("kid", faceSad, wide ? 286 : 218, wide ? 124 : 98, 1),
        grandma(nenekTired, wide ? 560 : 436, wide ? 172 : 142),
        ...customer("bapak", faceCalm, wide ? 168 : 124, wide ? 134 : 106, 2),
        ...customer("ibu", faceSad, wide ? 34 : 20, wide ? 146 : 116, 3),
        calculatorAt(wide ? 470 : 296),
      ],
      texts: [],
    };
  }

  if (picture === 3) {
    const thought = sum(wide ? 560 : 420, wide ? 66 : 48, !wide);
    return {
      layers: [
        ...child("bimo", wide ? 48 : 14, wide ? 138 : 108, 1),
        ...child("tala", wide ? 214 : 138, wide ? 138 : 108, 2),
        grandma(nenek, wide ? 416 : 288, wide ? 172 : 142),
        calculatorAt(wide ? 356 : 244),
        ...thought.layers,
      ],
      texts: thought.texts,
    };
  }

  return {
    layers: [
      ...child("bimo", wide ? 96 : 40, wide ? 138 : 112, 1, true),
      ...child("tala", wide ? 610 : 484, wide ? 138 : 112, 2, true),
      grandma(nenekGive, wide ? 336 : 252, wide ? 172 : 140),
    ],
    texts: [],
  };
}
