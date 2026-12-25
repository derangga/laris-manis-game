// Everyone and everything that moves in the village at a moment of the shift. All movement is a
// function of the shift, its moments and the game clock, so a pause freezes it.
import { customerAt } from "@laris/game/customer";
import type { Look } from "@laris/game/customer";
import { patienceLeft } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import type { ItemKind, StageId } from "@laris/game/stages";
import { compose, mix, mixVec3, multiplyTurns, turnAround } from "@laris/renderer/3d/math";
import type { Quat, Vec3 } from "@laris/renderer/3d/math";
import { fastStart, inOut } from "@laris/renderer/easing";
import type { Look3Model } from "@laris/renderer/look3/model";
import { FRAMES_PER_SECOND, pointOn, rowsOf } from "@laris/renderer/look3/moves";
import type { Drawn3, Mood } from "@laris/renderer/look3/renderer";
import { present } from "../present";
import type { Layout } from "../shift/layout";
import { isGuiding } from "../shift/guide";
import { GOODBYE_MS, isPaidShown, isStocked, WALK_MS } from "../shift/moments";
import type { Moments } from "../shift/moments";
import { peopleOf, progress } from "../shift/people";
import type { Person, Spot as Place } from "../shift/people";
import { patienceLevel } from "../ui/patience";
import {
  basketAt,
  basketOn,
  blinks,
  facing,
  noteIn,
  oyenOf,
  partOf,
  pose,
  ramp,
  sized,
} from "./figures";
import type { Act, Spot } from "./figures";
import {
  BAG_GIVEN,
  BAG_PACKS,
  BAG_WAITS,
  COUNTER,
  HELPING,
  LEAVING,
  lengthOf,
  NENEK,
  QUEUE,
  slotsFor,
  STATION,
  STROLL,
  TALA,
  TRAY,
  walkOn,
} from "./places";
import type { Stand } from "./places";

const LOOKS: Partial<Record<Look, string>> = { kid: "Kid", ibu: "Ibu", bapak: "Bapak" };
// How large each good stands on its tray. The packet leans back.
const GOODS: Partial<Record<ItemKind, { part: string; size: number; lean?: number }>> = {
  egg: { part: "Egg", size: 1.25 },
  noodles: { part: "Noodles", size: 1.28, lean: -14 },
  soap: { part: "Soap", size: 1.12 },
  soySauce: { part: "SoySauce", size: 1 },
};
const MOODS = { good: "happy", mid: "calm", low: "sad" } as const;

// One round of the walk, in frames, and how far it goes at the speed of the film.
const ROUND = 20;
const ROUND_METERS = 0.97;
// From this frame on the money is held out.
const HELD = 20;
const ASK_FRAMES = 44;
// How long the way out takes. It is longer than the walk of the game, so it starts before it. In 1-3
// the next one comes at once, and it ends after it.
const LEAVE_MS = 1400;
// Then the next one lets them go first, and steps up this fast.
const ROOM_MS = 300;
const STEP_MS = 500;
const HELP_MS = 700;
const WAVE_MS = 1900;
// The people who stroll by: how fast, in meters for each second, and how often they come.
const STROLL_SPEED = 1.3;
const STROLL_EVERY = 26_000;

// Off a place slowly, and then at one speed.
const setOff = (t: number) => (t < 0.2 ? (t * t) / 0.36 : (t - 0.1) / 0.9);
const over = ([x, y]: Spot, height: number): Vec3 => [x, height, -y];

const walking = (meters: number, how: number): Act => ({
  move: "Walk",
  frame: (meters / ROUND_METERS) * ROUND,
  how,
  repeats: true,
});
const placeOf = (place: Place): Stand =>
  place === "station" || place === "left" ? STATION : present(QUEUE[place], "a place in the queue");
// Lying on its back.
const flat = (angle: number) => multiplyTurns(facing(angle), turnAround([1, 0, 0], -Math.PI / 2));

export function createThings(model: Look3Model, stage: StageId) {
  const boneOf = (name: string) => {
    const index = model.bones.findIndex((bone) => bone.name === name);
    return { index, head: present(model.bones[index], name).head };
  };
  const hand = boneOf("hand.L");
  const arm = boneOf("forearm.L").head;
  // The middle of the palm: a little further than the wrist.
  const palm: Vec3 = [
    hand.head[0] + (hand.head[0] - arm[0]) * 0.45,
    hand.head[1] + (hand.head[1] - arm[1]) * 0.45,
    hand.head[2] + (hand.head[2] - arm[2]) * 0.45,
  ];

  const atHand = (rows: Float32Array): Vec3 => pointOn(rows, hand.index, palm);

  const put = (
    name: string,
    position: Vec3,
    { turn = facing(0), size = 1 }: { turn?: Quat; size?: number } = {},
  ): Drawn3 => ({
    part: partOf(model, name),
    rows: rowsOf(compose(position, turn, sized(size))),
    moves: true,
  });

  /** `close`: the camera stands at the counter, where nobody of the street is in the picture. */
  return (
    layout: Layout,
    shift: Shift,
    moments: Moments,
    time: number,
    still: boolean,
    close = false,
  ): Array<Drawn3> => {
    const { customer, index: here } = shift;
    const { phase, items, misses } = customer;
    const { departure, closedAt, payingAt, helpAt, arrivedAt } = moments;
    const things: Array<Drawn3> = [];
    // The frames since `at`, and how far something is that takes `ms`. With reduced motion it is
    // over at once.
    const frames = (at: number) => ((time - at) / 1000) * FRAMES_PER_SECOND;
    const after = (since: number | undefined, ms: number, delay = 0) => {
      if (since === undefined) {
        return 0;
      }
      return still ? Number(time >= since) : progress(time, since + delay, ms);
    };
    const breath = (who: number) => (still ? 0 : frames(0) + who * 13);
    const person = (
      name: string,
      who: number,
      stand: Stand,
      mood: Mood,
      acts: ReadonlyArray<Act>,
    ) => {
      const rows = pose(model, name, stand, breath(who), acts);
      const { part } = present(model.people.get(name), name);
      things.push({
        part,
        rows,
        mood: !still && blinks(time / 1000, who) ? "blink" : mood,
        moves: true,
      });
      return rows;
    };
    const waving = (since: number | undefined, how = 1): Act => {
      const frame = since === undefined ? 0 : frames(since);
      return {
        move: "Wave",
        frame,
        how: still ? 0 : how * Math.min(ramp(frame, 0, 5), 1 - ramp(frame, 42, 48)),
      };
    };
    // How far the money is held out: the arm stays there until it is taken.
    const paying = (since: number | undefined, now: number): Act => {
      const frame = since === undefined ? 0 : ((now - since) / 1000) * FRAMES_PER_SECOND;
      const how = still ? Number(frame >= 0) : ramp(frame, 0, 4);
      return { move: "Pay", frame: still ? HELD : Math.min(HELD, frame), how };
    };
    const goingFrom = (since: number, hold: number) => {
      const start = since + Math.max(0, hold + WALK_MS - LEAVE_MS);
      return still ? 0 : setOff(progress(time, start, LEAVE_MS));
    };

    const comes = ({ from, to, walked }: Person) => {
      const a = placeOf(from);
      const b = placeOf(to);
      const { meters, ...stand } = walkOn([a.at, b.at], walked, a.turn, b.turn);
      return {
        stand,
        walk: walking(meters, Math.min(ramp(walked, 0, 0.12), 1 - ramp(walked, 0.8, 1))),
      };
    };

    const leaves = (name: string, who: number) => {
      const { at, hold, served, payingAt: paidAt } = present(departure, "one who leaves");
      const going = goingFrom(at, hold);
      const { meters, ...stand } = walkOn(LEAVING, going, STATION.turn);
      const walk = ramp(going, 0, 0.08);
      const back = paying(paidAt, at);
      const rows = person(name, who, stand, served ? "happy" : "sad", [
        { ...back, how: served ? back.how * (1 - after(at, 250)) : 0 },
        ...(served ? [waving(at + 80, 1 - walk)] : []),
        walking(meters, walk),
      ]);
      if (name === "Ibu") {
        things.push(basketOn(model, rows));
      }
      if (!served) {
        return;
      }
      // The bag goes from the counter into the hand, and Ibu's into her basket.
      const taken = inOut(after(at, 350));
      const [x, y, z] = name === "Ibu" ? basketAt(model, rows) : atHand(rows);
      const carried: Vec3 = name === "Ibu" ? [x, y + 0.07, z] : [x, y - 0.3, z];
      const [bx, by, bz] = mixVec3(over(BAG_GIVEN, COUNTER), carried, taken);
      things.push(
        put("Bag", [bx, by + 0.2 * Math.sin(Math.PI * taken), bz], {
          turn: facing(stand.turn * taken),
          size: mix(1, name === "Ibu" ? 0.8 : 0.9, taken),
        }),
      );
    };

    // One in the queue. After 0:00 they wave, and walk back to where they came from.
    const waits = (name: string, who: Person) => {
      const { stand, walk } = comes(who);
      if (closedAt === undefined) {
        return person(name, who.index, stand, "calm", [walk]);
      }
      const going = goingFrom(closedAt, GOODBYE_MS);
      const [x, y] = stand.at;
      const { meters, ...gone } = walkOn([stand.at, [x - 2.6, y]], going, stand.turn);
      const how = ramp(going, 0, 0.08);
      const acts = [waving(closedAt + who.index * 90, 1 - how), walking(meters, how)];
      return person(name, who.index, gone, "happy", acts);
    };
    const buys = (name: string, who: Person) => {
      const { stand, walk } = comes(who);
      const left = patienceLeft(shift, time);
      // Their face shows how much patience is left, until a wrong total makes them sad.
      const mood =
        who.mood === "calm" && left !== null ? MOODS[patienceLevel(left * 100)] : who.mood;
      const asked = frames(arrivedAt + WALK_MS);
      const points = still || phase !== "asking" ? 0 : ramp(asked, 0, 6);
      const rows = person(name, who.index, stand, mood, [
        walk,
        { move: "Ask", frame: asked, how: points * (1 - ramp(asked, ASK_FRAMES - 6, ASK_FRAMES)) },
        ...(phase === "paying" ? [paying(payingAt, time)] : []),
      ]);
      if (phase === "paying") {
        things.push(noteIn(model, rows).note);
      }
      return rows;
    };

    const nameOf = (index: number) => {
      const { regular } = customerAt(stage, shift.seed, index);
      return present(LOOKS[regular], regular);
    };
    // With reduced motion they are gone as soon as the next one is here.
    const seen = (hold: number) => (still ? hold : Math.max(hold + WALK_MS, LEAVE_MS));
    if (departure && time - departure.at < seen(departure.hold)) {
      leaves(nameOf(departure.index), departure.index);
    }
    const rushed = !still && departure?.hold === 0 && departure.index !== here;
    for (const one of peopleOf(layout, shift, moments, time, still, true)) {
      if (one.index === departure?.index) {
        continue;
      }
      const who = rushed
        ? { ...one, walked: inOut(progress(time, arrivedAt + ROOM_MS, STEP_MS)) }
        : one;
      const name = nameOf(who.index);
      const rows = who.index > here ? waits(name, who) : buys(name, who);
      if (name === "Ibu") {
        things.push(basketOn(model, rows));
      }
    }

    // Tala waves at the first one of the day, and at everyone who paid.
    const { served = false, at: leftAt } = departure ?? {};
    const thanks = phase === "paying" || (served && time - present(leftAt, "a time") < GOODBYE_MS);
    person("Tala", 5, TALA, thanks ? "happy" : "calm", [
      ...(departure ? [] : [waving(arrivedAt)]),
      ...(served && leftAt !== undefined ? [waving(leftAt + 200)] : []),
    ]);

    // Nenek helps from the second wrong total until the right one, and then walks back. The guided
    // first customer finds her there already, and she stays until they leave.
    const guides = isGuiding(shift);
    const leaver = departure && departure.customer.misses >= 2 ? departure : undefined;
    let doneAt = misses >= 2 ? (payingAt ?? leftAt) : (leaver?.payingAt ?? leaver?.at);
    if (shift.options.guided && departure?.index === 0 && (shift.index === 0 || misses < 2)) {
      doneAt = departure.at;
    }
    const helps = guides || (misses >= 2 && phase === "asking");
    const done = guides ? 1 : inOut(after(helps ? helpAt : doneAt, HELP_MS));
    const { meters, ...stand } = helps
      ? walkOn(HELPING, done, NENEK.turn, 0)
      : walkOn(HELPING.toReversed(), doneAt === undefined ? 1 : done, 0, NENEK.turn);
    // She points at the goods as she starts to help, and not into the wave of Tala.
    const showsAt = guides && misses < 2 ? arrivedAt + WAVE_MS : (helpAt ?? time) + HELP_MS;
    const shows = helps && !still ? frames(showsAt) : 0;
    person("Nenek", 8, stand, helps ? "happy" : "calm", [
      walking(meters, Math.min(ramp(done, 0, 0.1), 1 - ramp(done, 0.85, 1))),
      {
        move: "Ask",
        frame: shows,
        how: ramp(shows, 0, 6) * (1 - ramp(shows, ASK_FRAMES - 6, ASK_FRAMES)),
      },
    ]);

    const slots = slotsFor(items.length);
    const crowded = slots.length > 3;
    const bagAt = crowded ? BAG_PACKS : BAG_WAITS;
    things.push(
      ...slots.map((slot) => ({
        part: partOf(model, "Tray"),
        rows: rowsOf(compose(over(slot, COUNTER), facing(0), sized(1))),
      })),
    );
    // The goods stand on their trays, and hop into the bag once the total is right.
    if (phase === "paying" || (phase === "asking" && isStocked(moments, time))) {
      for (const [i, { kind }] of items.entries()) {
        const { part, size, lean = 0 } = present(GOODS[kind], kind);
        const packed = phase === "paying" ? after(payingAt, 260, i * 60) : 0;
        if (packed < 1) {
          const lift = !still && time < (moments.pressed.get(i) ?? 0) ? 0.06 : 0;
          const came = phase === "asking" ? fastStart(after(arrivedAt, 260, WALK_MS + i * 60)) : 1;
          const slot = over(present(slots[i], "a tray"), TRAY + lift);
          const [x, y, z] = mixVec3(slot, over(bagAt, COUNTER + 0.2), packed);
          things.push(
            put(part, [x, y + 0.35 * Math.sin(Math.PI * packed), z], {
              turn: turnAround([1, 0, 0], (lean * Math.PI) / 180),
              size: size * Math.max(0.01, came) * (1 - 0.5 * packed),
            }),
          );
        }
      }
    }

    // The bag of the one at the station. Tala hands it over when the goods are in.
    const out = crowded ? fastStart(after(payingAt, 160)) * Number(phase === "paying") : 1;
    if (out > 0 && (departure?.index !== here || !served)) {
      const given = phase === "paying" ? inOut(after(payingAt, 380, 380)) : 0;
      const [x, y, z] = mixVec3(over(bagAt, COUNTER), over(BAG_GIVEN, COUNTER), given);
      things.push(put("Bag", [x, y + 0.45 * Math.sin(Math.PI * given), z], { size: out }));
    }

    // The money that was taken: two notes, one on the other.
    if (departure && isPaidShown(moments, time)) {
      const slid = fastStart(after(departure.at, 350));
      for (const [i, angle] of [-14, 12].entries()) {
        const lies = over(bagAt, COUNTER + 0.006 + i * 0.01);
        const [x, y, z] = mixVec3(over([-1.42, -0.47], COUNTER + 0.13), lies, slid);
        things.push(put("Note", [x, y, z], { turn: flat(angle), size: 1.15 }));
      }
    }

    things.push(...oyenOf(model, still ? 0 : time / 1000));

    if (!close) {
      const long = lengthOf(STROLL);
      for (const [i, name] of ["Villager_1", "Villager_2"].entries()) {
        // One behind the other. With reduced motion they stand on the path.
        const since = still ? 6000 : (time + 5000 - i * 900) % STROLL_EVERY;
        const walked = Math.max(0, (since / 1000) * STROLL_SPEED);
        if (walked < long) {
          const stand = walkOn(STROLL, still ? 0.62 - i * 0.07 : walked / long, 0);
          person(name, 11 + i, stand, "happy", still ? [] : [walking(walked, 1)]);
        }
      }
    }
    return things;
  };
}
