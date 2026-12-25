import type { Drawing } from "@laris/art/format";
import { goodsPool } from "@laris/art/goods";
import { tapHand } from "@laris/art/icons";
import { bag, bagPool, moneyPool, note, pile } from "@laris/art/money";
import { nenek } from "@laris/art/nenek";
import { oyenBody, oyenEyes, oyenPool, oyenTail } from "@laris/art/oyen";
import { eyes, faceCalm, faceHappy, faceSad } from "@laris/art/regulars";
import { toTile } from "@laris/art/tile";
import { customerAt } from "@laris/game/customer";
import type { Customer, Look } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { ItemKind, StageId } from "@laris/game/stages";
import { fastStart, inOut, thereAndBack } from "@laris/renderer/easing";
import { createPart, worldSprites } from "@laris/renderer/puppet";
import type { Sprite, Tile } from "@laris/renderer/sprite";
import { present } from "../present";
import type { ShopArt, WorldSet } from "../world/set";
import { isGuiding } from "./guide";
import { isHelping } from "./help";
import { QUEUE_SIZE } from "./layout";
import type { Layout, Point, Rect } from "./layout";
import {
  GOODBYE_MS,
  isBoxClosed,
  isPacking,
  isPaidShown,
  isStocked,
  isWaiting,
  WALK_MS,
} from "./moments";
import type { ChangeStep, Moments } from "./moments";

const cache = new Map<Drawing, Tile>();
// The renderer finds a tile by identity, so each drawing has exactly one.
function tileOf(drawing: Drawing): Tile {
  let tile = cache.get(drawing);
  if (!tile) {
    cache.set(drawing, (tile = toTile(drawing)));
  }
  return tile;
}

// The sky above the backdrop on a screen taller than the approved ones.
const sky: Drawing = {
  box: [0, 0, 8, 8],
  pivot: [0, 0],
  paths: [{ d: "M0 0H8V8H0Z", fill: "sky-top" }],
};

const goodOf = (set: WorldSet, kind: ItemKind) =>
  present(set.goods[kind], "the drawing of an item").drawing;

// Only what this shift can show, so that the atlas stays small.
const tilesOf = (set: WorldSet, stage: StageId, art: ShopArt): ReadonlyArray<Tile> => {
  const { back, postLeft, postRight, awningShade, hang, counter, awning, flags } = art;
  const looks = set.order?.looks(stage);
  const garland = set.wedding?.(stage)?.garland;
  const people = looks
    ? looks.map((look) => present(set.people[look], `the drawing of ${look}`))
    : Object.values(set.people);
  return [
    sky,
    ...back,
    ...(garland ? [garland] : []),
    ...(flags ? [flags] : []),
    postLeft,
    postRight,
    awningShade,
    hang,
    counter,
    awning,
    oyenPool,
    oyenTail,
    oyenBody,
    oyenEyes,
    // An order of its own is in the DOM. The belt and the closed boxes of bread are not.
    ...(set.order
      ? [set.order.gift, set.order.belt?.drawing].flatMap((drawing) => (drawing ? [drawing] : []))
      : [goodsPool, ...STAGES[stage].prices.map(([kind]) => goodOf(set, kind))]),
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
    ...Object.values(set.ownFaces).flatMap((faces) => Object.values(faces)),
    nenek,
    ...people.flatMap((parts) => Object.values(parts)),
    ...Object.values(set.change?.held ?? {}),
  ].map(tileOf);
};

// How long Nenek takes to come in.
const NENEK_MS = 300;

// From 0 to 1, `duration` after `at`. A frame's time can be a little before the tap's.
const progress = (time: number, at: number, duration: number) =>
  Math.min(1, Math.max(0, (time - at) / duration));

// She helps after wrong totals, and guides the first customer.
const isNenekThere = (shift: Shift, step: ChangeStep | undefined) =>
  isHelping(shift.customer) || isGuiding(shift, step);

export type Person = {
  // Which customer of the shift, counted from 0.
  readonly index: number;
  // The middle of their feet.
  readonly x: number;
  // 1 at the station, smaller in the queue.
  readonly size: number;
  readonly mood: "calm" | "sad" | "happy";
  readonly hands: "none" | "rest" | "pay" | "wave";
  // Arms in front of the counter.
  readonly front: boolean;
};

const between = (from: number, to: number, t: number) => from + (to - from) * t;

// How many of `most` wait. In no-timer mode the shift has a last customer, so the queue gets
// shorter.
export function queued({ index, clock }: Shift, closedAt: number | undefined, most: number) {
  if (closedAt === undefined && clock.kind === "off") {
    return Math.max(0, Math.min(most, clock.limit - index - 1));
  }
  return most;
}

function leaverHands(served: boolean, walked: number): Person["hands"] {
  if (served) {
    return "wave";
  }
  return walked > 0 ? "none" : "rest";
}

function moodOf(customer: Customer): Person["mood"] {
  const { phase, misses, changeMisses } = customer;
  if (phase === "change" && changeMisses > 0) {
    return "sad";
  }
  if (!isWaiting(customer)) {
    return "happy";
  }
  // Also puzzled after a wrong one on the shelf.
  return misses > 0 || (customer.missing?.open && customer.missing.wrong) ? "sad" : "calm";
}

// The hands of the customer at the station, `arrival` from 0 to 1.
function stationHands(
  { phase }: Customer,
  arrival: number,
  step: ChangeStep | undefined,
): Person["hands"] {
  // Behind the counter while the drawer is open.
  if (arrival < 1 || step === "open") {
    return "none";
  }
  return phase === "asking" || step === "take" ? "rest" : "pay";
}

// Who is on screen, back to front.
export function peopleOf(
  layout: Layout,
  shift: Shift,
  moments: Moments,
  time: number,
  still: boolean,
): Array<Person> {
  const { index, customer } = shift;
  const { departure, arrivedAt, closedAt } = moments;
  const { feet, front, queue, offstage } = layout;
  // How far a walk that starts at `at` is. With reduced motion it is over at once.
  const walk = (at: number, ms = WALK_MS) =>
    still ? Number(time >= at) : inOut(progress(time, at, ms));
  // Change is taken first, so the next one walks up in the time that is left.
  const taking = departure?.changed && departure.hold < WALK_MS ? departure.hold : 0;
  const arrival = walk(arrivedAt + taking, WALK_MS - taking);
  const step = moments.stepOf?.(shift, moments, time);
  const people: Array<Person> = [];

  // Nenek takes the place of the queue.
  const nenekThere = isNenekThere(shift, step);
  const { line } = moments;
  const waiting = nenekThere || line ? 0 : queued(shift, closedAt, queue.length);
  const home = closedAt === undefined ? 0 : walk(closedAt + GOODBYE_MS);
  const places = [...queue, offstage];
  const [first = offstage] = queue;
  for (let place = waiting; place > 0 && home < 1; place--) {
    people.push({
      index: index + place,
      x:
        between(
          present(places[place], "a place in the queue"),
          present(places[place - 1], "a place in the queue"),
          arrival,
        ) +
        (offstage - first) * home,
      size: QUEUE_SIZE,
      mood: "calm",
      hands: closedAt === undefined ? "none" : "wave",
      front: false,
    });
  }

  if (line && !nenekThere) {
    people.push(...line.people(layout, time));
  }

  if (departure) {
    const walked = walk(departure.at + departure.hold);
    if (walked < 1) {
      people.push({
        index: departure.index,
        // Far enough left to take the raised hand off the screen too.
        x: feet.x - (feet.x + front) * walked,
        size: 1,
        mood: departure.served ? "happy" : "sad",
        // The hand that takes the change lies over the tray, so the screen draws it.
        hands:
          step === "give" || departure.customer.phase === "packing"
            ? "none"
            : leaverHands(departure.served, walked),
        front: true,
      });
    }
  }

  // Nobody is at the station during the choice between two queues.
  if (departure?.index !== index && customer.phase !== "choosing") {
    const from = line?.from(layout, index) ?? { x: first, size: QUEUE_SIZE };
    people.push({
      index,
      x: between(from.x, feet.x, arrival),
      size: between(from.size, 1, arrival),
      mood: moodOf(customer),
      // Off the counter while the trays lie there.
      // With two queues they come along the counter, their hands on it.
      hands: isPacking(shift, moments, time)
        ? "none"
        : stationHands(customer, line ? 1 : arrival, step),
      front: true,
    });
  }
  return people;
}

// Puts the drawing's own coordinate (0, 0) at (left, top).
const place = (
  drawing: Drawing,
  left: number,
  top: number,
  scaleX = 1,
  scaleY = scaleX,
): Sprite & { readonly scaleY: number } => ({
  tile: tileOf(drawing),
  x: left + drawing.pivot[0] * scaleX,
  y: top + drawing.pivot[1] * scaleY,
  scaleX,
  scaleY,
});

const target = ({ x, y, width, height }: Rect): Sprite => ({
  tile: { box: [0, 0, width, height], pivot: [0, 0], paths: [] },
  x,
  y,
});

const radians = (degrees: number) => (degrees * Math.PI) / 180;

// How open the eyes are.
function lidsAt(seconds: number, still: boolean) {
  const blink = (((seconds / 4.6) % 1) + 1) % 1;
  return still || blink < 0.95 ? 1 : 1 - 0.9 * thereAndBack((blink - 0.95) / 0.05);
}

function puppet(set: WorldSet, look: Look, paid: number | null) {
  const art = present(set.people[look], `the drawing of ${look}`);
  const own = set.ownFaces[look] ?? { calm: faceCalm, sad: faceSad, happy: faceHappy };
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
  const faces = { calm: onBody(own.calm), sad: onBody(own.sad), happy: onBody(own.happy) };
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
  // A note with its number is drawn tilted already. The warung's is tilted here.
  const held = set.change?.held[paid ?? 0];
  const money = onArm(held ?? note);
  money.rotation = held ? 0 : radians(-6);
  const thumb = onArm(art.thumb);
  return {
    root,
    body,
    eyes: open,
    faces,
    restLeft,
    restRight,
    waveUpper,
    forearm,
    payArm,
    payRest: payArm.y,
    // The back is drawn behind the counter, the arms in front of it.
    back: [root, body, head, open, faces.calm, faces.sad, faces.happy, cover],
    arms: [restLeft, restRight, waveUpper, forearm, payArm, money, thumb],
  };
}

export function createScene(layout: Layout, set: WorldSet, stage: StageId) {
  const { scene: width, view, counter: extra, feet, oyen } = layout;
  // With change to give, `tucked` is its place behind the counter.
  const bagAt: Layout["bag"] & { tucked?: Point } = set.change?.bags(layout) ?? layout.bag;
  const height = view.height;
  const floor = height - 144 - extra;
  const cover = Math.max(1, width / 612);
  // One puppet for each customer on screen, by their number.
  const puppets = new Map<number, ReturnType<typeof puppet>>();
  const unit = layout.front / 160;
  const art = set.shops?.[stage] ?? set.shop;
  const { back, postLeft, postRight, awningShade, hang, counter, awning, flags } = art;
  const behind: Array<Sprite> = [
    place(sky, 0, 0, width / 8, height / 8),
    ...back.map((drawing) => place(drawing, width / 2 - 306 * cover, floor - 250 * cover, cover)),
  ];
  const garland = set.wedding?.(stage)?.garland;
  if (garland) {
    behind.push(place(garland, 0, 6, cover));
  }
  if (flags) {
    behind.push(place(flags, 0, 4, cover));
  }
  const shop: Array<Sprite> = [
    place(postLeft, 0, 0, 1, floor / 216),
    // Its pivot is the right edge of its box.
    place(postRight, width - postRight.box[2], 0, 1, floor / 216),
    place(awningShade, 0, 30, width / 612, 1),
  ];
  const hanging = place(hang, 10, 40);
  const table = place(counter, 0, height - 150 - extra, width / 612, (150 + extra) / 150);
  // The pattern repeats, so a further copy carries on where the one before ends.
  const [, , span] = awning.box;
  const roof = Array.from({ length: Math.ceil(width / span) }, (_, i) =>
    place(awning, i * span, 0),
  );
  const cat = (drawing: Drawing) => place(drawing, oyen.x, oyen.y, oyen.width / 118);
  const pool = cat(oyenPool);
  const tail = cat(oyenTail);
  const body = cat(oyenBody);
  const catEyes = cat(oyenEyes);

  const puppetOf = ({ seed }: Shift, index: number) => {
    let found = puppets.get(index);
    if (!found) {
      const { regular, payment } = customerAt(stage, seed, index);
      puppets.set(index, (found = puppet(set, regular, payment)));
    }
    return found;
  };

  const pose = (
    shift: Shift,
    person: Person,
    moments: Moments,
    seconds: number,
    still: boolean,
  ) => {
    const customer = puppetOf(shift, person.index);
    const { root, faces, payArm } = customer;
    root.x = person.x;
    root.y = feet.y;
    root.scaleX = root.scaleY = unit * person.size;
    // Each one starts at a different moment, so they do not move together.
    const breath = (seconds + person.index * 1.3) / 3.2;
    customer.body.scaleY = still ? 1 : 1 + 0.014 * inOut(thereAndBack(breath));
    customer.eyes.scaleY = lidsAt(seconds + person.index * 1.7, still);
    for (const [name, face] of Object.entries(faces)) {
      face.hidden = name !== person.mood;
    }
    const { hands } = person;
    customer.restLeft.hidden = hands === "none" || !person.front;
    customer.restRight.hidden = hands !== "rest";
    payArm.hidden = hands !== "pay";
    customer.waveUpper.hidden = customer.forearm.hidden = hands !== "wave";
    customer.forearm.rotation = still ? 0 : radians(-7 + 19 * inOut(thereAndBack(seconds / 0.7)));
    // Held out from 26px higher.
    const held = still ? 1 : fastStart(progress(seconds * 1000, moments.payingAt ?? 0, 300));
    payArm.y = customer.payRest - (26 * (1 - held)) / unit;
    return customer;
  };

  // `shift` gives what is there, `moments` and `time` how far each movement is.
  const frame = (shift: Shift, moments: Moments, time: number, still: boolean): Array<Sprite> => {
    const seconds = time / 1000;
    const { phase, items } = shift.customer;
    const asking = phase === "asking";
    const lids = lidsAt(seconds, still);
    const there = peopleOf(layout, shift, moments, time, still);
    for (const index of puppets.keys()) {
      if (!there.some((person) => person.index === index)) {
        puppets.delete(index);
      }
    }
    const people = there.map((person) => ({
      person,
      parts: pose(shift, person, moments, seconds, still),
    }));

    const sway = still ? 0 : radians(1.6 * (2 * inOut(thereAndBack(seconds / 4)) - 1));
    const wag = still ? 0 : radians(-5 + 14 * inOut(thereAndBack(seconds / 2.4)));

    const sprites = [...behind];
    for (const { parts } of people) {
      worldSprites(parts.back, sprites);
    }
    sprites.push(...shop, { ...hanging, rotation: sway });
    const step = moments.stepOf?.(shift, moments, time);
    if (isNenekThere(shift, step)) {
      // In from the right edge. The guide of 1-1 is there from the start. She breathes like the
      // others.
      const come =
        still || moments.helpAt === undefined
          ? 1
          : fastStart(progress(time, moments.helpAt, NENEK_MS));
      const x = width + 50 + (layout.nenek.x - width - 50) * come;
      const breath = still ? 1 : 1 + 0.014 * inOut(thereAndBack(seconds / 3.2 + 0.5));
      sprites.push(place(nenek, x - 50, layout.nenek.y - 130 * breath, 1, breath));
    }
    // The queue waves from behind the counter, and the hand shows in front of the post.
    for (const { person, parts } of people) {
      if (!person.front) {
        worldSprites(parts.arms, sprites);
      }
    }
    sprites.push(table);
    const belt = set.order?.belt;
    if (belt) {
      const { drawing, end } = belt;
      sprites.push(place(drawing, end(layout) - drawing.box[2], height - 94));
    }
    for (const { person, parts } of people) {
      if (person.front) {
        worldSprites(parts.arms, sprites);
      }
    }
    sprites.push(...roof, pool, { ...tail, rotation: wag }, body, {
      ...catEyes,
      scaleY: catEyes.scaleY * lids,
    });

    if (asking && !set.order && isStocked(moments, time)) {
      for (const [i, item] of items.entries()) {
        const rect = present(layout.items[i], "an item's place");
        const scale = layout.artWidth / 78;
        const left = rect.x + (rect.width - layout.artWidth) / 2;
        const top = layout.artBottom - 80 * scale;
        const lift = !still && time < (moments.pressed.get(i) ?? 0) ? 5 : 0;
        sprites.push(
          place(goodsPool, left, top, scale),
          place(goodOf(set, item.kind), left, top - lift, scale),
        );
      }
    }

    const scale = oyen.width / 118;
    const { waiting, given } = bagAt;
    // Oyen pushes it across once the total is right. The bag's own box starts at (0, 56) and is
    // 60 high. While change is given it stands behind the counter.
    const drawBag = (
      customer: Customer,
      pushed: number,
      shifted: number,
      tucked: boolean,
      // With the trays on screen: whether a box is green.
      green?: boolean,
    ) => {
      const to = (tucked && bagAt.tucked) || given;
      const parcel = set.order?.parcel?.(layout, customer, pushed, tucked, green);
      const x = waiting.x + (to.x + (parcel?.bag ?? 0) - waiting.x) * pushed + shifted;
      const y = waiting.y + (to.y - waiting.y) * pushed - 116 * scale;
      const at = tucked ? sprites.indexOf(table) : sprites.length;
      // null: it all went into boxes, or nothing is packed yet.
      const loose =
        parcel?.bag === null ? [] : [place(bagPool, x, y, scale), place(bag, x, y, scale)];
      const gifts = parcel?.gifts.map(([drawing, left, ...rest]) =>
        place(drawing, left + shifted, ...rest),
      );
      sprites.splice(at, 0, ...(gifts ?? []), ...loose);
    };

    const { departure } = moments;
    // It leaves with the customer who paid.
    const leaver = people.find(({ person }) => person.index === departure?.index);
    if (departure?.served && leaver) {
      drawBag(departure.customer, 1, leaver.person.x - feet.x, departure.changed);
    }
    // The bag for the customer at the station.
    if (phase !== "choosing" && (departure?.index !== shift.index || !departure.served)) {
      const packing = isPacking(shift, moments, time);
      const pushed = asking || phase === "gaveUp" || packing ? 0 : 1;
      const slide = still ? 1 : fastStart(progress(time, moments.payingAt ?? 0, 350));
      const green = packing ? isBoxClosed(moments, time) : undefined;
      drawBag(shift.customer, pushed * slide, 0, packing || step === "open", green);
    }

    if (departure && isPaidShown(moments, time)) {
      // Slides from where the customer held it: 80px across and 34px down.
      const left = still ? 0 : 1 - fastStart(progress(time, departure.at, 350));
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
    // Every drawing that a frame can hold, for the renderer's atlas.
    tiles: tilesOf(set, stage, art),
    // In the order of the items, then the money.
    targets: {
      items: set.order ? [] : layout.items.map(target),
      money: target(layout.money),
    },
    frame,
  };
}
