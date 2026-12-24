import type { Drawing } from "@laris/art/format";
import { egg, goodsPool, noodles, soap, soySauce } from "@laris/art/goods";
import { tapHand } from "@laris/art/icons";
import { bag, bagPool, moneyPool, note, pile } from "@laris/art/money";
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
import { toTile } from "@laris/art/tile";
import type { Regular } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import type { ItemKind } from "@laris/game/stages";
import { fastStart, inOut, thereAndBack } from "@laris/renderer/easing";
import { createPart, worldSprites } from "@laris/renderer/puppet";
import type { Sprite, Tile } from "@laris/renderer/sprite";
import type { Layout, Rect } from "./layout";

const cache = new Map<Drawing, Tile>();
// The renderer finds a tile by identity, so each drawing has exactly one.
function tileOf(drawing: Drawing): Tile {
  let tile = cache.get(drawing);
  if (!tile) cache.set(drawing, (tile = toTile(drawing)));
  return tile;
}

// The sky above the backdrop on a screen taller than the approved ones.
const sky: Drawing = {
  box: [0, 0, 8, 8],
  pivot: [0, 0],
  paths: [{ d: "M0 0H8V8H0Z", fill: "sky-top" }],
};

const GOODS = { egg, noodles, soap, soySauce } satisfies Record<ItemKind, Drawing>;

export const tiles: readonly Tile[] = [
  sky,
  backdrop,
  postLeft,
  postRight,
  awningShade,
  snacks,
  counter,
  awning,
  oyenPool,
  oyenTail,
  oyenBody,
  oyenEyes,
  goodsPool,
  ...Object.values(GOODS),
  bagPool,
  bag,
  moneyPool,
  pile,
  note,
  tapHand,
  eyes,
  faceCalm,
  faceSad,
  faceHappy,
  ...Object.values(regulars).flatMap((parts) => Object.values(parts)),
].map(tileOf);

// How long the customer waves before walking off, and how long the walk takes. In milliseconds.
export const GOODBYE_MS = 2000;
const WALK_MS = 600;

// When things happened, on the frame clock. The shift itself holds no animation.
export type Moments = {
  // Item position to the end of its press.
  readonly pressed: Map<number, number>;
  payingAt?: number;
  takenAt?: number;
};

// From 0 to 1, `duration` after `at`. A frame's time can be a little before the tap's.
const progress = (time: number, at: number, duration: number) =>
  Math.min(1, Math.max(0, (time - at) / duration));

// Puts the drawing's own coordinate (0, 0) at (left, top).
const place = (
  drawing: Drawing,
  left: number,
  top: number,
  scaleX = 1,
  scaleY = scaleX,
): Sprite => ({
  tile: tileOf(drawing),
  x: left + drawing.pivot[0] * scaleX,
  y: top + drawing.pivot[1] * scaleY,
  scaleX,
  scaleY,
});

const target = ({ x, y, width, height }: Rect): Sprite => ({
  tile: { box: [0, 0, width, height], pivot: [0, 0], shapes: [] },
  x,
  y,
});

const radians = (degrees: number) => (degrees * Math.PI) / 180;

function puppet(regular: Regular) {
  const art = regulars[regular];
  const root = createPart({});
  // Parts share the 160 x 200 person box, whose bottom middle is the root.
  const under = (drawing: Drawing) =>
    createPart({
      tile: tileOf(drawing),
      parent: root,
      x: drawing.pivot[0] - 80,
      y: drawing.pivot[1] - 200,
    });
  const body = under(art.torso);
  const onBody = (drawing: Drawing) => Object.assign(under(drawing), { parent: body });
  const head = onBody(art.head);
  const open = onBody(eyes);
  const faces = { calm: onBody(faceCalm), sad: onBody(faceSad), happy: onBody(faceHappy) };
  const cover = onBody(art.cover);
  const restLeft = under(art.restLeft);
  const restRight = under(art.restRight);
  const waveUpper = under(art.waveUpper);
  const forearm = under(art.forearm);
  const payArm = under(art.payArm);
  const onArm = (drawing: Drawing) =>
    createPart({
      tile: tileOf(drawing),
      parent: payArm,
      x: drawing.pivot[0] - art.payArm.pivot[0],
      y: drawing.pivot[1] - art.payArm.pivot[1],
    });
  const money = onArm(note);
  // The note is held a little tilted.
  money.rotation = radians(-6);
  const thumb = onArm(art.thumb);
  return {
    root,
    body,
    eyes: open,
    faces,
    restRight,
    waveUpper,
    forearm,
    payArm,
    // The back is drawn behind the counter, the arms in front of it.
    back: [root, body, head, open, faces.calm, faces.sad, faces.happy, cover],
    arms: [restLeft, restRight, waveUpper, forearm, payArm, money, thumb],
  };
}

export function createScene(layout: Layout, regular: Regular) {
  const { scene: width, view, counter: extra, feet, front, oyen, bag: bagAt } = layout;
  const height = view.height;
  const floor = height - 144 - extra;
  const cover = Math.max(1, width / 612);
  const customer = puppet(regular);
  const restY = customer.payArm.y;
  const unit = front / 160;
  const behind: Sprite[] = [
    place(sky, 0, 0, width / 8, height / 8),
    place(backdrop, width / 2 - 306 * cover, floor - 250 * cover, cover),
  ];
  const shop: Sprite[] = [
    place(postLeft, 0, 0, 1, floor / 216),
    // Its pivot is the right edge of a 26 wide box.
    place(postRight, width - 26, 0, 1, floor / 216),
    place(awningShade, 0, 30, width / 612, 1),
  ];
  const hanging = place(snacks, 10, 40);
  const table = place(counter, 0, height - 150 - extra, width / 612, (150 + extra) / 150);
  // The pattern repeats, so a second copy carries on where the first ends.
  const roof = [place(awning, 0, 0), ...(width > 612 ? [place(awning, 612, 0)] : [])];
  const cat = [oyenPool, oyenTail, oyenBody, oyenEyes].map((drawing) =>
    place(drawing, oyen.x, oyen.y, oyen.width / 118),
  );
  const [pool, tail, body, catEyes] = cat as [Sprite, Sprite, Sprite, Sprite];

  // `shift` gives what is there, `moments` and `time` how far each movement is.
  const frame = (shift: Shift, moments: Moments, time: number, still: boolean): Sprite[] => {
    const seconds = time / 1000;
    const { phase, items, misses } = shift.customer;
    const asking = phase === "asking";
    const since = moments.takenAt === undefined ? 0 : time - moments.takenAt;
    const walked = since < GOODBYE_MS ? 0 : still ? 1 : progress(since, GOODBYE_MS, WALK_MS);
    const gone = walked >= 1;

    const { root, faces } = customer;
    // Far enough left to take the raised hand off the screen too.
    root.x = feet.x - (feet.x + front) * inOut(walked);
    root.y = feet.y;
    root.scaleX = root.scaleY = unit;
    root.hidden = gone;
    customer.body.scaleY = still ? 1 : 1 + 0.014 * inOut(thereAndBack(seconds / 3.2));
    const blink = (seconds / 4.6) % 1;
    const lids = still || blink < 0.95 ? 1 : 1 - 0.9 * thereAndBack((blink - 0.95) / 0.05);
    customer.eyes.scaleY = lids;
    const mood = asking ? (misses > 0 ? "sad" : "calm") : "happy";
    for (const [name, face] of Object.entries(faces)) face.hidden = name !== mood;
    customer.restRight.hidden = !asking;
    customer.payArm.hidden = phase !== "paying";
    customer.waveUpper.hidden = customer.forearm.hidden = phase !== "leaving";
    customer.forearm.rotation = still ? 0 : radians(-7 + 19 * inOut(thereAndBack(seconds / 0.7)));
    // Held out from 26px higher.
    const held = still ? 1 : fastStart(progress(time, moments.payingAt ?? 0, 300));
    customer.payArm.y = restY - (26 * (1 - held)) / unit;

    const sway = still ? 0 : radians(1.6 * (2 * inOut(thereAndBack(seconds / 4)) - 1));
    const wag = still ? 0 : radians(-5 + 14 * inOut(thereAndBack(seconds / 2.4)));

    const sprites = [...behind];
    worldSprites(customer.back, sprites);
    sprites.push(...shop, { ...hanging, rotation: sway }, table);
    worldSprites(customer.arms, sprites);
    sprites.push(...roof, pool, { ...tail, rotation: wag }, body, {
      ...catEyes,
      scaleY: catEyes.scaleY! * lids,
    });

    if (asking) {
      for (const [i, item] of items.entries()) {
        const rect = layout.items[i]!;
        const scale = layout.artWidth / 78;
        const left = rect.x + (rect.width - layout.artWidth) / 2;
        const top = layout.artBottom - 80 * scale;
        const lift = !still && time < (moments.pressed.get(i) ?? 0) ? 5 : 0;
        sprites.push(
          place(goodsPool, left, top, scale),
          place(GOODS[item.kind], left, top - lift, scale),
        );
      }
    }

    if (!gone) {
      // Oyen pushes it across once the total is right.
      const pushed = asking ? 0 : still ? 1 : fastStart(progress(time, moments.payingAt ?? 0, 350));
      const { waiting, given } = bagAt;
      const scale = oyen.width / 118;
      // The bag's own box starts at (0, 56) and is 60 high. It leaves with the customer.
      const x = waiting.x + (given.x - waiting.x) * pushed + (root.x - feet.x);
      const y = waiting.y + (given.y - waiting.y) * pushed - 116 * scale;
      sprites.push(place(bagPool, x, y, scale), place(bag, x, y, scale));
    }

    if (phase === "leaving" && since < GOODBYE_MS) {
      // Slides from where the customer held it: 80px across and 34px down.
      const left = still ? 0 : 1 - fastStart(progress(since, 0, 350));
      const x = layout.pile.x - 80 * left;
      const y = layout.pile.y - 34 * left;
      sprites.push(place(moneyPool, x, y), place(pile, x, y));
    }

    if (phase === "paying") {
      const point = still ? 0 : inOut(thereAndBack(seconds));
      sprites.push(place(tapHand, layout.pay.x + 6 - 5 * point, layout.pay.y + 4 - 8 * point));
    }

    return sprites;
  };

  return {
    // In the order of the items, then the money.
    targets: { items: layout.items.map(target), money: target(layout.money) },
    frame,
  };
}
