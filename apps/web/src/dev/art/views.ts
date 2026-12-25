import type { Drawing } from "@laris/art/format";
import { egg, goodsPool, noodles, soap, soySauce } from "@laris/art/goods";
import { iconBag, iconClock, iconPause, tapHand } from "@laris/art/icons";
import { bag, bagPool, moneyPool, note, pile } from "@laris/art/money";
import { nenekCheer } from "@laris/art/cheer";
import { nenek } from "@laris/art/nenek";
import { oyenBody, oyenEyes, oyenPool, oyenTail } from "@laris/art/oyen";
import { eyes, faceCalm, faceHappy, faceSad, regulars } from "@laris/art/regulars";
import {
  awning,
  awningShade,
  backdrop,
  counter,
  postLeft,
  postRight,
  snacks,
} from "@laris/art/scene";
import { present } from "../../present";

// Where a drawing goes: the place of its pivot, in CSS pixels of the view.
export type Item = {
  readonly drawing: Drawing;
  readonly x: number;
  readonly y: number;
  readonly scaleX: number;
  readonly scaleY: number;
  // Radians, clockwise on screen.
  readonly rotation: number;
};

export type View = {
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly items: ReadonlyArray<Item>;
};

// Puts the drawings' own coordinate (0, 0) at (left, top).
const place = (
  drawings: ReadonlyArray<Drawing>,
  left: number,
  top: number,
  scaleX = 1,
  scaleY = scaleX,
): Array<Item> =>
  drawings.map((drawing) => ({
    drawing,
    x: left + drawing.pivot[0] * scaleX,
    y: top + drawing.pivot[1] * scaleY,
    scaleX,
    scaleY,
    rotation: 0,
  }));

type Look = keyof typeof regulars;
type Mood = "calm" | "sad" | "happy";
type Hands = "none" | "rest" | "pay" | "wave";

const FACES = { calm: faceCalm, sad: faceSad, happy: faceHappy };

const bodyOf = (look: Look, mood: Mood) => {
  const { torso, head, cover } = regulars[look];
  return [torso, head, eyes, FACES[mood], cover];
};

function arms(look: Look, hands: Hands, left: number, top: number, scale: number): Array<Item> {
  if (hands === "none") {
    return [];
  }
  const parts = regulars[look];
  const at = (...drawings: Array<Drawing>) => place(drawings, left, top, scale);
  if (hands === "rest") {
    return at(parts.restLeft, parts.restRight);
  }
  if (hands === "wave") {
    return at(parts.restLeft, parts.waveUpper, parts.forearm);
  }
  return [
    ...at(parts.restLeft, parts.payArm),
    // The note is held a little tilted.
    ...at(note).map((item) => ({ ...item, rotation: (-6 * Math.PI) / 180 })),
    ...at(parts.thumb),
  ];
}

export type State = "ask" | "help" | "pay" | "done";

function moodOf(state: State): Mood {
  if (state === "pay" || state === "done") {
    return "happy";
  }
  return state === "help" ? "sad" : "calm";
}

// The scene of ShiftScreen without the parts the DOM draws, with the mockup's arithmetic.
export function scene(screenWidth: number, height: number, state: State): View {
  const width = screenWidth - 232;
  const wide = width > 505;
  const tall = height - 204;
  const front = tall * 0.8;
  const back = tall * 0.68 * 0.8;
  const left = wide ? 66 : 48;
  const given = state === "pay" || state === "done";
  const mood = moodOf(state);
  const hands = { ask: "rest", help: "rest", pay: "pay", done: "wave" } as const;
  const top = (size: number) => height - 146 - size * 1.25;
  const waiting: Array<Item> =
    state === "help"
      ? []
      : (["kid", "bapak"] as const).flatMap((look, i) =>
          place(
            bodyOf(look, "calm"),
            width - back * (i ? 1 : 2) + (i ? 2 : 6),
            top(back),
            back / 160,
          ),
        );
  const slice = (width - 612) / 2;
  const floor = height - 144;

  const oyenWidth = 118;
  const oyenLeft = width - (wide ? 14 : 0) - oyenWidth;
  const oyenTop = height - 36 - oyenWidth;
  const bagScale = (oyenWidth * 60) / 118 / 60;
  const bagLeft = given ? left - 14 : oyenLeft;
  const givenBottom = wide ? 62 : 70;
  const bagBottom = given ? givenBottom : 36 + (oyenWidth * 2) / 118;

  const itemWidth = wide ? 96 : 86;
  const goods = given
    ? []
    : [egg, noodles, soySauce].flatMap((drawing, i) => {
        const x = (wide ? 30 : 4) + i * (itemWidth + (wide ? 28 : 6)) + (itemWidth - 78) / 2;
        // Above the price tag and its gap.
        return place([goodsPool, drawing], x, height - 53 - 80);
      });

  const money =
    state === "done"
      ? place([moneyPool, pile], wide ? left + front + 34 : left + front + 2, height - 56 - 62)
      : [];
  const payX = left + (front * 151) / 160;
  const payY = 146 - (tall * 47) / 200;

  return {
    label: `${state}, ${screenWidth} x ${height}`,
    width,
    height,
    items: [
      ...place([backdrop], slice, height - 144 - 250),
      ...waiting,
      ...place(bodyOf("ibu", mood), left, top(front), front / 160),
      ...place([postLeft], 0, 0, 1, floor / 216),
      // Its pivot is the right edge of a 26 wide box.
      ...place([postRight], width - 26, 0, 1, floor / 216),
      ...place([awningShade], 0, 30, width / 612, 1),
      ...place([snacks], 10, 40),
      ...(state === "help" ? place([nenek], width - 8 - 100, height - 146 - 130) : []),
      ...place([counter], 0, height - 150, width / 612, 1),
      ...arms("ibu", hands[state], left, top(front), front / 160),
      ...place([awning], 0, 0),
      ...place([oyenPool, oyenTail, oyenBody, oyenEyes], oyenLeft, oyenTop, oyenWidth / 118),
      ...goods,
      ...place([bagPool, bag], bagLeft, height - bagBottom - 116 * bagScale, bagScale),
      ...money,
      ...(state === "pay" ? place([tapHand], payX + 6, height - (payY - 60) - 56) : []),
    ],
  };
}

// The smallest box around the drawings, then drawn `scaleX` and `scaleY` times as large.
function alone(
  label: string,
  drawings: ReadonlyArray<Drawing>,
  scaleX: number,
  scaleY = scaleX,
): View {
  const left = Math.min(...drawings.map(({ box }) => box[0]));
  const top = Math.min(...drawings.map(({ box }) => box[1]));
  const right = Math.max(...drawings.map(({ box }) => box[0] + box[2]));
  const bottom = Math.max(...drawings.map(({ box }) => box[1] + box[3]));
  return {
    label,
    width: (right - left) * scaleX,
    height: (bottom - top) * scaleY,
    items: place(drawings, -left * scaleX, -top * scaleY, scaleX, scaleY),
  };
}

const isUniform = (scale: number | readonly [number, number]): scale is number =>
  typeof scale === "number";

// In paint order: a pool goes first, and the label measures the last drawing.
const sizes = (
  name: string,
  drawings: ReadonlyArray<Drawing>,
  scales: ReadonlyArray<number | readonly [number, number]>,
) =>
  scales.map((scale) => {
    const [x, y] = isUniform(scale) ? [scale, scale] : scale;
    const [, , width, height] = present(drawings.at(-1), "a drawing").box;
    return alone(`${name} ${Math.round(width * x)} x ${Math.round(height * y)}`, drawings, x, y);
  });

// The narrow scene shows only part of the backdrop and the awning.
const cropped = (name: string, drawing: Drawing, x: number): Array<View> => {
  const [, , , height] = drawing.box;
  return [408, 612].map((width) => ({
    label: `${name} ${width} x ${height}`,
    width,
    height,
    items: place([drawing], x && (width - 612) / 2, 0),
  }));
};

const customer = (look: Look, mood: Mood, hands: Hands): Array<View> =>
  [125, 149].map((width) => {
    const scale = width / 160;
    // Room for the arm that pays, which reaches past the 160 x 200 box.
    const left = 6 * scale;
    return {
      label: `${look} ${mood}, ${hands}, ${width}`,
      width: 206 * scale,
      height: 278 * scale,
      items: [...place(bodyOf(look, mood), left, 0, scale), ...arms(look, hands, left, 0, scale)],
    };
  });

export type Group = {
  readonly title: string;
  readonly background: "sky" | "wood" | "wall";
  readonly views: ReadonlyArray<View>;
};

const MOODS = ["calm", "sad", "happy"] as const;
const HANDS = ["none", "rest", "pay", "wave"] as const;
const LOOKS = ["ibu", "kid", "bapak"] as const;

export const groups: ReadonlyArray<Group> = [
  {
    title: "Shift",
    background: "wall",
    views: (["ask", "help", "pay", "done"] as const).flatMap((state) => [
      scene(640, 360, state),
      scene(844, 390, state),
    ]),
  },
  {
    title: "Scene",
    background: "wall",
    views: [
      ...cropped("backdrop", backdrop, 1),
      ...sizes(
        "counter",
        [counter],
        [
          [408 / 612, 1],
          [1, 1],
        ],
      ),
      ...cropped("awning", awning, 0),
      ...cropped("awning shade", awningShade, 0),
      ...sizes("left post", [postLeft], [1, [1, 246 / 216]]),
      ...sizes("right post", [postRight], [1, [1, 246 / 216]]),
      ...sizes("hanging snacks", [snacks], [1, 1]),
    ],
  },
  {
    title: "Goods",
    background: "wood",
    views: (
      [
        ["egg", egg],
        ["noodles", noodles],
        ["soy sauce", soySauce],
        ["soap", soap],
      ] as const
    ).flatMap(([name, drawing]) => sizes(name, [goodsPool, drawing], [56 / 78, 1])),
  },
  {
    title: "Money and bag",
    background: "wood",
    views: [
      ...sizes("note", [note], [125 / 160, 149 / 160]),
      ...sizes("pile", [moneyPool, pile], [1, 1]).map((view, i) => ({
        ...view,
        label: `pile ${i ? 844 : 640}`,
      })),
      ...sizes("bag", [bagPool, bag], [55 / 60, 1]),
    ],
  },
  {
    title: "Customers at the counter",
    background: "sky",
    views: LOOKS.flatMap((look) => [
      ...MOODS.flatMap((mood) => customer(look, mood, "rest")),
      ...HANDS.filter((hands) => hands !== "rest").flatMap((hands) =>
        customer(look, hands === "none" ? "calm" : "happy", hands),
      ),
    ]),
  },
  {
    title: "Customers waiting",
    background: "sky",
    views: LOOKS.flatMap((look) =>
      [85, 101].map((width) => alone(`${look} ${width}`, bodyOf(look, "calm"), width / 160)),
    ),
  },
  {
    title: "Nenek",
    background: "sky",
    // Her widths are of the 100 wide box. Her raised hands reach outside it.
    views: [
      // 100 during a shift, the others on the screens around it.
      ...[100, 116, 150].map((width) => alone(`nenek ${width}`, [nenek], width / 100)),
      ...[106, 142].map((width) => alone(`nenek cheering ${width}`, [nenekCheer], width / 100)),
    ],
  },
  {
    title: "Oyen",
    background: "wood",
    views: [108, 118].map((width) => {
      const scale = width / 118;
      return {
        label: `oyen ${width}`,
        width: 136 * scale,
        height: 126 * scale,
        items: place([oyenPool, oyenTail, oyenBody, oyenEyes], 4 * scale, 0, scale),
      };
    }),
  },
  {
    title: "Tap hand and icons",
    background: "sky",
    views: [
      ...sizes("tap hand", [tapHand], [1, 1]),
      ...sizes("bag icon", [iconBag], [1, 1]),
      ...sizes("clock icon", [iconClock], [1, 1]),
      ...sizes("pause icon", [iconPause], [1, 1]),
    ],
  },
];
