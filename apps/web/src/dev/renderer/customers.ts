import { fastStart, inOut, thereAndBack } from "@laris/renderer/easing";
import { createPart, worldSprites } from "@laris/renderer/puppet";
import type { Part } from "@laris/renderer/puppet";
import type { Sprite, Tile } from "@laris/renderer/sprite";
import { createTrack, moveTo, valueAt } from "@laris/renderer/timeline";
import type { Track } from "@laris/renderer/timeline";
import { present } from "../../present";
import type { Layout } from "./scene";
import { ellipse, rect, tile } from "./shapes";

type Look = {
  skin: string;
  skinShade: string;
  shirt: string;
  cover: ReadonlyArray<{ d: string; fill: string }>;
};

const ink = (alpha: number) => `rgba(18, 54, 58, ${alpha})`;
const INK_SHADE = ink(0.14);
const HAND_SHADOW = "rgba(122, 69, 6, 0.32)";

// A line with round ends, as a shape to fill.
function capsule(x1: number, y1: number, x2: number, y2: number, width: number) {
  const r = width / 2;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const nx = ((y1 - y2) / length) * r;
  const ny = ((x2 - x1) / length) * r;
  const arc = `A${r} ${r} 0 0 0`;
  return `M${x1 + nx} ${y1 + ny}L${x2 + nx} ${y2 + ny}${arc} ${x2 - nx} ${y2 - ny}L${x1 - nx} ${y1 - ny}${arc} ${x1 + nx} ${y1 + ny}Z`;
}

// Parts are drawn in the design's 160 x 200 person box.
function parts({ skin, skinShade, shirt, cover }: Look) {
  const restSleeve =
    "M22 160C8 168-3 182-4 197C3 202 18 202 25 197C25 187 30 178 41 171C38 162 30 157 22 160Z";
  const waveSleeve =
    "M138 160C148 167 156 180 157 197C152 201 134 201 129 197C127 184 124 177 119 171C122 162 130 157 138 160Z";
  const paySleeve =
    "M138 160C152 167 163 188 165 211C160 219 141 219 135 212C134 193 128 180 118 171C121 162 130 157 138 160Z";
  return {
    body: tile(
      [14, 104, 132, 96],
      [80, 200],
      [
        { d: "M14 200C14 150 40 130 80 130S146 150 146 200Z", fill: shirt },
        { d: "M104 134C132 142 146 162 146 200H112C116 176 114 152 104 134Z", fill: INK_SHADE },
        { d: rect(66, 104, 28, 36), fill: skin },
      ],
    ),
    head: tile(
      [24, 6, 112, 120],
      [80, 114],
      [
        { d: ellipse(80, 74, 41, 44), fill: skin },
        { d: ellipse(38, 78, 8, 11), fill: skin },
        { d: ellipse(122, 78, 8, 11), fill: skin },
        ...cover,
        { d: "M68 101C74 108 86 108 92 101C86 104 74 104 68 101Z", fill: "#7a2b22" },
      ],
    ),
    eyes: tile(
      [57, 70, 46, 16],
      [80, 78],
      [
        { d: ellipse(64, 78, 5.5, 7), fill: "#22211f" },
        { d: ellipse(96, 78, 5.5, 7), fill: "#22211f" },
        { d: ellipse(66, 75, 2, 2), fill: "#ffffff" },
        { d: ellipse(98, 75, 2, 2), fill: "#ffffff" },
      ],
    ),
    // The left arm, resting, turning at the shoulder. The right one is the same tile mirrored.
    restArm: tile(
      [-6, 156, 49, 66],
      [33, 164],
      [
        { d: ellipse(17, 215, 22, 6), fill: HAND_SHADOW },
        { d: capsule(21, 203, 29, 209, 8.5), fill: skinShade },
        {
          d: "M0 194H22C26 199 27 206 25 212C23 216 19 217.5 16 216.5C13 218.5 9 218.5 6 216.5C2 217.5-2 215.5-3 211C-4 205-3 199 0 194Z",
          fill: skin,
        },
        {
          d: [4.5, 11, 17.5].map((x) => capsule(x, 210.5, x, 216, 1.8)).join(""),
          fill: skinShade,
        },
        { d: restSleeve, fill: shirt },
        { d: restSleeve, fill: INK_SHADE },
      ],
    ),
    waveUpper: tile(
      [117, 156, 42, 46],
      [143, 192],
      [
        { d: waveSleeve, fill: shirt },
        { d: waveSleeve, fill: ink(0.2) },
      ],
    ),
    // The forearm and open hand, turning at the elbow.
    forearm: tile(
      [121, 110, 39, 92],
      [143, 192],
      [
        { d: rect(137, 146, 13, 22), fill: skinShade },
        {
          d: [
            capsule(135.5, 134, 133, 121, 6.4),
            capsule(141, 131, 140.5, 115, 6.4),
            capsule(147, 131, 148.5, 116, 6.4),
            capsule(152.5, 134, 156, 122, 6.4),
            capsule(135, 146, 127, 139, 7),
          ].join(""),
          fill: skin,
        },
        {
          d: "M133 134C133 129 155 129 155.5 135C157 147 152 156 144 156C136 156 132 147 133 134Z",
          fill: skin,
        },
        {
          d: "M129 195L132 163C138 160 148 160 154 163L156 195C151 201 134 201 129 195Z",
          fill: shirt,
        },
        {
          d: "M132 163C138 160 148 160 154 163L154.4 169C148 166 138 166 131.4 169Z",
          fill: ink(0.18),
        },
        { d: capsule(129, 193, 132, 163, 2), fill: ink(0.28) },
      ],
    ),
    payArm: tile(
      [117, 156, 80, 120],
      [150, 165],
      [
        { d: ellipse(160, 268, 36, 7), fill: HAND_SHADOW },
        { d: paySleeve, fill: shirt },
        { d: paySleeve, fill: INK_SHADE },
        {
          d: "M139 214H161C166 220 167 230 163 236C158 241 142 241 137 236C133 230 134 220 139 214Z",
          fill: skin,
        },
      ],
    ),
    // Drawn over the note.
    thumb: tile(
      [134, 216, 17, 26],
      [141, 223],
      [
        { d: capsule(141, 223, 144.5, 236, 11), fill: skinShade },
        { d: capsule(141, 222.5, 144, 235, 9), fill: skin },
      ],
    ),
  };
}

const note = tile(
  [116, 226, 70, 41],
  [151, 246],
  [
    { d: rect(116.8, 226.8, 68.4, 39.4), fill: "#2a62b8" },
    { d: rect(119.2, 229.2, 63.6, 34.6), fill: "#8db8ea" },
    // The inner rectangle runs the other way round, so only a frame is filled.
    { d: `${rect(121.6, 231.6, 58.8, 29.8)}M123.4 233.4v26.2h55.2v-26.2Z`, fill: "#fff4dc" },
    { d: ellipse(151, 248, 13, 9.5), fill: "#fff4dc" },
    {
      d: "M144 253V243H149C153 243 153 248 150 249L153 253H150L147.5 249.5H146.5V253ZM146.5 245.2V247.3H149C150.5 247.3 150.5 245.2 149 245.2ZM154 256V246H157.5C162 246 162 253 157.5 253H156.5V256ZM156.5 248V251H157.5C159 251 159 248 157.5 248Z",
      fill: "#2a62b8",
    },
  ],
);

// Ibu in a hijab, a child in a cap and Bapak in a peci.
const LOOKS = [
  parts({
    skin: "#e0a576",
    skinShade: "#c5875a",
    shirt: "#2a62b8",
    cover: [
      {
        d: `M80 8C40 8 28 46 30 82C31 108 46 124 80 124S129 108 130 82C132 46 120 8 80 8ZM46 78a34 38 0 1 1 68 0a34 38 0 1 1-68 0Z`,
        fill: "#e9559a",
      },
    ],
  }),
  parts({
    skin: "#c98a5b",
    skinShade: "#ac6f42",
    shirt: "#ffffff",
    cover: [
      { d: "M38 56C38 14 122 14 122 56Z", fill: "#d3322b" },
      { d: rect(34, 52, 92, 9), fill: "#a81f1c" },
    ],
  }),
  parts({
    skin: "#b97a4e",
    skinShade: "#99603a",
    shirt: "#7a2f22",
    cover: [
      { d: "M44 50L48 20H112L116 50C96 40 64 40 44 50Z", fill: "#22211f" },
      { d: "M64 96C74 90 86 90 96 96C86 101 74 101 64 96Z", fill: "#7d7d7d" },
    ],
  }),
] as const;

export const customerTiles: ReadonlyArray<Tile> = [
  ...LOOKS.flatMap((look) => Object.values(look)),
  note,
];

type Hands = "none" | "rest" | "pay" | "wave";
type Step = { seconds: number; hands: Hands; taken: 0 | 1; move?: "leave" | "up" };

// The script for the customer at the counter. It repeats with the next one.
export const STEPS: ReadonlyArray<Step> = [
  { seconds: 2.2, hands: "rest", taken: 0 },
  { seconds: 2.2, hands: "pay", taken: 0 },
  { seconds: 0.35, hands: "pay", taken: 1 },
  { seconds: 0.65, hands: "none", taken: 1 },
  { seconds: 2.4, hands: "wave", taken: 1 },
  { seconds: 1, hands: "wave", taken: 1, move: "leave" },
  { seconds: 1, hands: "none", taken: 0, move: "up" },
];
export const CYCLE_SECONDS = STEPS.reduce((total, step) => total + step.seconds, 0);

const mod = (n: number, by: number) => ((n % by) + by) % by;

// `served` counts the customers before the one now at the counter.
function stepAt(time: number) {
  let served = Math.floor(time / CYCLE_SECONDS);
  let since = served * CYCLE_SECONDS;
  let i = 0;
  let step = present(STEPS[i], "a step");
  while (i < STEPS.length - 1 && time >= since + step.seconds) {
    since += step.seconds;
    step = present(STEPS[++i], "a step");
  }
  if (step.move === "up") {
    served++;
  }
  return { step, since, served };
}

function customer(look: (typeof LOOKS)[number], breath: number, blink: number) {
  const root = createPart({});
  const body = createPart({ tile: look.body, parent: root });
  const head = createPart({ tile: look.head, parent: body, y: -86 });
  const eyes = createPart({ tile: look.eyes, parent: head, y: -36 });
  const left = createPart({ tile: look.restArm, parent: body, x: -47, y: -36 });
  const right = createPart({ tile: look.restArm, parent: body, x: 47, y: -36, scaleX: -1 });
  const upper = createPart({ tile: look.waveUpper, parent: body, x: 63, y: -8 });
  const forearm = createPart({ tile: look.forearm, parent: upper });
  const pay = createPart({ tile: look.payArm, parent: body, x: 70, y: -35 });
  const money = createPart({ tile: note, parent: pay, x: 1, y: 81, rotation: -Math.PI / 30 });
  const thumb = createPart({ tile: look.thumb, parent: pay, x: -9, y: 58 });
  return {
    breath,
    blink,
    parts: { root, body, eyes, left, right, upper, forearm, pay, money },
    // The body is drawn behind the counter, the arms in front of it.
    torso: [root, body, head, eyes] satisfies Array<Part>,
    arms: [left, right, upper, forearm, pay, money, thumb] satisfies Array<Part>,
    hands: "none" as Hands,
    // 0 is the counter, 1 and 2 the waiting places, -1 gone to the left, 3 not yet in from the right.
    place: createTrack(0, fastStart),
    give: createTrack(1, fastStart),
    taken: createTrack(0, fastStart),
    waving: createTrack(0, inOut),
  };
}

function follow(track: Track, to: number, since: number, seconds: number) {
  if (seconds === 0 || to !== track.to) {
    moveTo(track, to, since, seconds);
  }
}

// `behind` is drawn before the counter and `front` after it. Both lists are reused by the next call.
export function createCustomers(reducedMotion: () => boolean) {
  const people = [
    customer(LOOKS[0], 0, 0),
    customer(LOOKS[1], 0.37, 0.31),
    customer(LOOKS[2], 0.71, 0.63),
  ];
  const behind: Array<Sprite> = [];
  const front: Array<Sprite> = [];
  let last = -Infinity;

  function pose({ step, since, served }: ReturnType<typeof stepAt>, instant: boolean) {
    for (const [i, person] of people.entries()) {
      const role = mod(i - served, 3);
      const place = role === 0 && step.move === "leave" ? -1 : role;
      // The one who left comes back as the newcomer, swapped while off screen.
      if (place - person.place.to > 1) {
        moveTo(person.place, place + 1, since, 0);
      }
      follow(person.place, place, since, instant ? 0 : 0.6);
      person.hands = role === 0 ? step.hands : "none";
      const paying = person.hands === "pay";
      const waving = person.hands === "wave";
      follow(person.give, paying ? 0 : 1, since, instant || !paying ? 0 : 0.3);
      follow(person.taken, step.taken, since, instant || !step.taken ? 0 : 0.35);
      follow(person.waving, waving ? 1 : 0, since, instant || !waving ? 0 : 0.2);
    }
  }

  return (milliseconds: number, { width, height, wide }: Layout) => {
    const time = milliseconds / 1000;
    const still = reducedMotion();
    const now = stepAt(time);
    // First frame, or a hidden tab came back: stand as the step before left everyone, then go on.
    if (time < last || time - last > 0.3) {
      pose(stepAt(now.since - 0.001), true);
    }
    last = time;
    pose(now, still);

    // A screen taller than a phone keeps the 640 x 360 sizes (rules: Tablet).
    const tall = (height > 390 ? 360 : height) - 204;
    const big = tall * 0.8;
    const small = big * 0.68;
    const counter = (wide ? 66 : 48) + big / 2;
    const second = width - small / 2 + 2;
    // The middle of a customer at each place, from -1 to 3. Leaving takes the raised hand off screen too.
    const xs = [counter - 240, counter, second - small + 4, second, second + 220];

    behind.length = 0;
    front.length = 0;
    // The last in the queue is furthest back.
    for (let role = 2; role >= 0; role--) {
      const person = present(people[mod(now.served + role, 3)], "a customer");
      const { root, body, eyes, left, right, upper, forearm, pay, money } = person.parts;
      const place = valueAt(person.place, time);
      const from = Math.min(3, Math.floor(place + 1));
      const size = big - (big - small) * Math.min(1, Math.max(0, place));
      const start = present(xs[from], "a place");
      root.x = start + (present(xs[from + 1], "a place") - start) * (place + 1 - from);
      root.y = height - 146;
      root.scaleX = root.scaleY = size / 160;

      const blink = (time / 4.6 + person.blink) % 1;
      body.scaleY = still ? 1 : 1 + 0.014 * inOut(thereAndBack(time / 3.2 + person.breath));
      eyes.scaleY = still || blink < 0.95 ? 1 : 1 - 0.9 * thereAndBack((blink - 0.95) / 0.05);
      const swing = -7 + 19 * inOut(thereAndBack(time / 0.7));
      forearm.rotation = still ? 0 : valueAt(person.waving, time) * swing * (Math.PI / 180);

      // Screen pixels, in the person box's units.
      const px = 1 / root.scaleX;
      const taken = valueAt(person.taken, time);
      pay.y = -35 - 26 * px * valueAt(person.give, time);
      money.x = 1 + 80 * px * taken;
      money.y = 81 + 34 * px * taken;

      left.hidden = person.hands === "none";
      right.hidden = person.hands !== "rest";
      upper.hidden = person.hands !== "wave";
      pay.hidden = person.hands !== "pay";
      money.hidden = taken >= 1;

      worldSprites(person.torso, behind);
      worldSprites(person.arms, front);
    }
    return { behind, front };
  };
}

// `matches` stays up to date, so reading it each frame follows a change of the setting.
const motion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");

export const customers = createCustomers(() => motion?.matches ?? false);
