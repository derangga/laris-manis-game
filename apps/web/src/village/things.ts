// Everyone and everything that moves in the village at a moment of the shift. All movement is a
// function of the shift, its moments and the game clock, so a pause freezes it.
import { customerAt, isCounted, notesOf } from "@laris/game/customer";
import { patienceLeft } from "@laris/game/shift";
import type { Customer } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage, StageId } from "@laris/game/stages";
import { compose, mix, mixVec3, multiplyTurns, turnAround } from "@laris/renderer/3d/math";
import type { Quat, Vec3 } from "@laris/renderer/3d/math";
import { fastStart, inOut } from "@laris/renderer/easing";
import type { Look3Model } from "@laris/renderer/look3/model";
import { FRAMES_PER_SECOND, pointOn, rowsOf } from "@laris/renderer/look3/moves";
import type { Drawn3, Mood } from "@laris/renderer/look3/renderer";
import { present } from "../present";
import type { Layout } from "../shift/layout";
import { isGuiding } from "../shift/guide";
import { isHelping } from "../shift/help";
import {
  BOX_MS,
  GOODBYE_MS,
  isBoxClosed,
  isPacking,
  isPaidShown,
  isStocked,
  TAKE_MS,
  WALK_MS,
} from "../shift/moments";
import type { Moments } from "../shift/moments";
import { CROWD, isPart, peopleOf, progress, queued, waitingNow } from "../shift/people";
import type { Person, Spot as Post } from "../shift/people";
import { patienceLevel } from "../ui/patience";
import { GIVE_MS } from "../world/change/step";
import {
  basketAt,
  basketOn,
  blinks,
  facing,
  noteIn,
  OPEN_WRIST,
  oyenOf,
  partOf,
  pose,
  ramp,
  sized,
} from "./figures";
import type { Act, Spot } from "./figures";
import { COUNTER, lengthOf, onTrail, slotsFor, TRAY, walkOn } from "./places";
import type { Place, Stand } from "./places";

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
// How long the change takes to reach the hand.
const COINS_MS = 300;
// In a world with change, how long the arm takes out or back.
const REACH_MS = 350;
// How long one takes to the queue from off the picture, where that is far.
const ENTER_MS = 2600;
// The crowd of a rush: how long each takes, and how long after the one before.
const CROWD_MS = 1400;
const STAGGER_MS = 120;
// Then the next one lets them go first, and steps up this fast.
const ROOM_MS = 300;
const TABLE_ROOM_MS = 550;
const STEP_MS = 600;
const HELP_MS = 700;
const WAVE_MS = 1900;
// The people who stroll by: how fast, in meters for each second, and how often they come.
const STROLL_SPEED = 1.3;
const STROLL_EVERY = 26_000;

// How long a cloth of the sign takes to fall.
const CLOTH_MS = 700;
// How high each tier of the cake stands on the one under it, and how far it drops in.
const TIERS = ["Cake_1", "Cake_2", "Cake_3"];
const DROP = 0.45;
const DROP_MS = 400;
// How far a customer raises what they bought, to hold it over a work table.
const LIFT = 1;
const ON_PALM = 0.09;
// A big item on the palm: smaller, this much further out, and this low on the way around.
const BIG_CARRIED = 0.55;
const BIG_OUT = 0.16;
const BIG_DIP = 0.6;
// A closed box is this high, and carried a little smaller. Its bow is at this height.
const BOX_HIGH = 0.2;
const CARRIED = 0.8;
const BOW = 0.24;
// How long a box takes from the table to the counter.
const BOX_MOVE_MS = 450;

/** What a customer takes: closed boxes, and whether a bag. `green` is there while the trays are. */
export type Holds = (
  customer: Customer,
  green?: boolean,
) => { readonly boxes: number; readonly bag: boolean };
const A_BAG: Holds = () => ({ boxes: 0, bag: true });

// Off a place slowly, and then at one speed.
const setOff = (t: number) => (t < 0.2 ? (t * t) / 0.36 : (t - 0.1) / 0.9);
const over = ([x, y]: Spot, height: number): Vec3 => [x, height, -y];

export const nowhere = rowsOf(compose([0, 0, 0], facing(0), sized(1)));

/** What the room of a world shows beside what always stands there: the view outside, and what is up for a holiday. */
export function roomOf(
  model: Look3Model,
  place: Place,
  stage: StageId,
  {
    dusk = 0,
    over = false,
    wide = false,
  }: { readonly dusk?: number; readonly over?: boolean; readonly wide?: boolean } = {},
) {
  const holiday = place.holiday?.stage === stage ? place.holiday : undefined;
  const { view } = place;
  const sign = holiday ? { part: holiday.sign, lower: holiday.lower } : place.sign;
  const outside = holiday ? (holiday.view ?? view?.evening) : dusk > 0.5 && view?.evening;
  const names = [...(view ? [outside || view.day] : []), ...(holiday ? [holiday.flags] : [])];
  const things = names.map((name): Drawn3 => ({ part: partOf(model, name), rows: nowhere }));
  if (sign && !over) {
    const lower = compose([0, wide ? -sign.lower : 0, 0], facing(0), sized(1));
    things.push({ part: partOf(model, sign.part), rows: rowsOf(lower) });
  }
  return things;
}

/** The flowers, and the cake as far as `served` customers made it. The newest tier is `fall` high. */
export function cakeOf(model: Look3Model, at: Spot, served: number, fall = 0): Array<Drawn3> {
  const tiers = Math.min(TIERS.length, served);
  // The top comes with the third.
  const names = [
    "Cake_Stand",
    ...TIERS.slice(0, tiers),
    ...(tiers === TIERS.length ? ["Cake_Top"] : []),
  ];
  const newest = names.indexOf(TIERS[tiers - 1] ?? "");
  return [
    { part: partOf(model, "Flowers"), rows: nowhere },
    ...names.map((name, i) => ({
      part: partOf(model, name),
      rows: rowsOf(
        compose(over(at, COUNTER + (newest >= 0 && i >= newest ? fall : 0)), facing(0), sized(1)),
      ),
      moves: true,
    })),
  ];
}

/** The sign of a new branch, with a cloth over each word that `served` customers have not uncovered.
 * The one that fell last is `down` of its way there. */
export function signOf(
  model: Look3Model,
  { board, cloths }: NonNullable<Place["shopSign"]>,
  served: number,
  down = 1,
): Array<Drawn3> {
  const hanging = cloths.flatMap(([name, fall], i): Array<Drawn3> => {
    if (i < served - 1 || (i === served - 1 && down >= 1)) {
      return [];
    }
    const drop = i < served ? fall * down : 0;
    const rows = rowsOf(compose([0, -drop, 0], facing(0), sized(1)));
    return [{ part: partOf(model, name), rows, moves: true }];
  });
  return [{ part: partOf(model, board), rows: nowhere }, ...hanging];
}

const walking = (meters: number, how: number): Act => ({
  move: "Walk",
  frame: (meters / ROUND_METERS) * ROUND,
  how,
  repeats: true,
});
// Where the money leaves the hand of the customer.
const HANDED: Spot = [-1.42, -0.47];
// The second note in a hand: turned, beside the first and behind it.
const FAN = { turn: 0.45, aside: 0.07, behind: 0.008 };
// How far back from the first the second one lies on the counter.
const SECOND = 0.24;
// How far a fan opens, in steps of a fan of two. With more notes each step is smaller.
const WIDEST = 1.8;
// Lying on its back.
const flat = (angle: number) => multiplyTurns(facing(angle), turnAround([1, 0, 0], -Math.PI / 2));

// How long after they left they walk off. One with change takes it first.
const lag = (hold: number, changed = false) =>
  Math.max(changed ? Math.min(hold, GIVE_MS) : 0, hold + WALK_MS - LEAVE_MS);

// The arm of the market, `how` far out. Blended, so that it can swing around the counter.
const reach = (how: number, wrist?: Quat): Act => ({
  move: "Pay",
  frame: HELD,
  how,
  swing: true,
  ...(wrist && { wrist }),
});

export function createThings(
  model: Look3Model,
  stage: StageId,
  place: Place,
  holds: Holds = A_BAG,
) {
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
  // The same of the other hand.
  const other = boneOf("hand.R").index;
  const otherPalm: Vec3 = [-palm[0], palm[1], palm[2]];

  const put = (
    name: string,
    position: Vec3,
    { turn = facing(0), size = 1 }: { turn?: Quat; size?: number } = {},
  ): Drawn3 => ({
    part: partOf(model, name),
    rows: rowsOf(compose(position, turn, sized(size))),
    moves: true,
  });

  // Closed boxes stand one on the other.
  const boxAt = (i: number): Vec3 =>
    over(present(place.boxes, "a place for boxes"), COUNTER + i * BOX_HIGH);

  const bigOf = ({ items }: Customer) =>
    items.map(({ kind }) => place.big?.parts[kind]).find((part) => part !== undefined);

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
    const { departure, closedAt, payingAt, takenAt, helpAt, arrivedAt, cameAt } = moments;
    // In the profit report nobody buys, and Nenek stands forward.
    const { reportAt, solvedAt } = moments;
    const report = reportAt !== undefined;
    const step = moments.stepOf?.(shift, moments, time);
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
    const body = (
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
    // One customer, who may be two bodies. `beside` is what the other does besides.
    const person = (
      name: string,
      who: number,
      stand: Stand,
      mood: Mood,
      acts: ReadonlyArray<Act>,
      beside: ReadonlyArray<Act> = [],
    ) => {
      const pair = place.pairs?.[name];
      if (!pair) {
        return body(name, who, stand, mood, acts);
      }
      const radians = (stand.turn * Math.PI) / 180;
      // To the side of the counter, as the two face the player.
      const at = (side: number): Stand => ({
        at: [
          stand.at[0] + pair.shift[0] + side * (pair.apart / 2) * Math.cos(radians),
          stand.at[1] + pair.shift[1] + side * (pair.apart / 2) * Math.sin(radians),
        ],
        turn: stand.turn,
      });
      // Each waves and points with the arm that is away from the other: a wave is of the right arm,
      // and whoever pays or points does it with the left. The other's arms never reach for money.
      const own = acts.map((act) => (act.move === "Wave" ? { ...act, mirror: true } : act));
      const others = [...acts.filter(({ move }) => move !== "Pay"), ...beside].map((act) =>
        act.move === "Ask" ? { ...act, mirror: true } : act,
      );
      body(pair.with, who + 3, at(-1), mood, others);
      return body(name, who, at(1), mood, own);
    };
    const waving = (name: string, since: number | undefined, how = 1): Act => {
      const frame = since === undefined ? 0 : frames(since);
      // A wave is of the right arm. One who holds something in that hand waves with the left alone.
      const carrying = place.carries?.includes(name);
      return {
        move: "Wave",
        frame,
        how: still ? 0 : how * Math.min(ramp(frame, 0, 5), 1 - ramp(frame, 42, 48)),
        ...(carrying && { mirror: true, arm: true }),
      };
    };
    // How far the money is held out: the arm stays there until it is taken.
    const paying = (since: number | undefined, now: number): Act => {
      if (place.change) {
        return reach(
          still || since === undefined ? after(since, 0) : progress(now, since, REACH_MS),
        );
      }
      const frame = since === undefined ? 0 : ((now - since) / 1000) * FRAMES_PER_SECOND;
      const how = still ? Number(frame >= 0) : ramp(frame, 0, 4);
      return { move: "Pay", frame: still ? HELD : Math.min(HELD, frame), how };
    };
    const goingFrom = (since: number, wait: number) =>
      still ? 0 : setOff(progress(time, since + wait, LEAVE_MS));

    // In a stage with a rush the queue grows and shrinks, and the shift says how long it is.
    const { rush, waiting = 2 } = STAGES[stage] as Stage;
    const behind = rush ? waitingNow(shift) : layout.queue.length;
    const page = rush
      ? { ...layout, queue: Array.from({ length: behind }, (_, i) => layout.queue[i] ?? 0) }
      : layout;
    // The first one after the rush. Those who are too many still stand where the crowd did.
    const thinning = rush && here === rush.to + 1;
    const stood = thinning ? queued({ ...shift, index: here - 1 }, closedAt, CROWD) : behind;

    const standOf = (post: Post): Stand => {
      if (post === "station" || post === "left") {
        return place.station;
      }
      // The queue may be shorter than the place has room for.
      return post < stood ? present(place.queue[post], "a place in the queue") : place.enters;
    };
    const stepping = (meters: number, walked: number) =>
      walking(meters, Math.min(ramp(walked, 0, 0.12), 1 - ramp(walked, 0.8, 1)));
    // Who came in as the queue moved on before stands here now, and the rush has a longer queue. Its
    // crowd walks in its own time, and nobody comes in as the queue grows short after it.
    const newest = (here === rush?.from ? waiting : stood) - 1;
    const cameIn = !rush || (here - 1 !== rush.from && here - 1 !== rush.to + 1);
    // One for this place of the queue who is still on the way in from past the edge, if they are.
    // shortcut: only the last to come in is followed. Keep more arrival times if a child can ever serve
    // two orders within ENTER_MS.
    const onWayIn = (post: Post) => {
      if (!place.change || still || !cameIn || post !== newest || cameAt === undefined) {
        return undefined;
      }
      const done = inOut(progress(time, cameAt, ENTER_MS));
      const { at, turn } = standOf(post);
      const way = walkOn([place.enters.at, at], done, place.enters.turn, turn);
      return done < 1 ? { ...way, done } : undefined;
    };
    const comes = ({ from, to, walked, trail }: Person) => {
      if (trail && place.queues) {
        const { meters, ...stand } = onTrail(place.queues, trail);
        // One who stands has no way behind them.
        const way = meters > 0 && isPart(trail) ? stepping(meters, trail.walked).how : 0;
        return { stand, walk: walking(meters, way) };
      }
      const a = standOf(from);
      const b = standOf(to);
      const { meters, ...stand } = walkOn([a.at, b.at], walked, a.turn, b.turn);
      const walk = stepping(meters, walked);
      // The queue may move on while one is still on the way in: they take the step as they finish it.
      const rest = onWayIn(from);
      if (!rest) {
        return { stand, walk };
      }
      const there = stepping(rest.meters, rest.done);
      return {
        stand: {
          at: [rest.at[0] + stand.at[0] - a.at[0], rest.at[1] + stand.at[1] - a.at[1]] as const,
          turn: rest.turn + stand.turn - a.turn,
        },
        walk: walking(rest.meters + meters, Math.max(there.how, walk.how)),
      };
    };

    // One of two queues who is not served.
    const lines = (name: string, who: Person) => {
      const { stand, walk } = comes(who);
      // A wave takes an arm from the walk, so one who walks does not wave.
      const waves = who.hands === "wave" ? [waving(name, closedAt, 1 - walk.how)] : [];
      return person(name, who.index, stand, who.mood, [...waves, walk]);
    };

    const leaves = (name: string, who: number) => {
      const left = present(departure, "one who leaves");
      const { at, hold, served, changed, payingAt: paidAt } = left;
      // Nothing for one who gave up.
      const { boxes, bag } = holds(left.customer);
      const going = goingFrom(at, lag(hold, changed));
      const { meters, ...stand } = walkOn(place.leaving, going, place.station.turn);
      const walk = ramp(going, 0, 0.08);
      // A work table would hide what hangs from a hand, so they hold it up, on the open palm. Ibu's
      // bag goes into her basket.
      const big = bigOf(left.customer);
      const holdsUp = !!place.table && served && (boxes > 0 || !!big || (bag && name !== "Ibu"));
      const back = paying(paidAt, at);
      // The arm goes back once the money is taken, and with the change once that is in the hand.
      const arm = changed
        ? reach(1 - after(at + COINS_MS, REACH_MS), OPEN_WRIST)
        : { ...back, how: served ? back.how * (1 - after(at, 250)) : 0 };
      const up = changed ? 1 : Math.max(back.how, after(at, 250));
      // The bag goes from the counter into the hand, and Ibu's into her basket.
      const taken = inOut(after(changed ? at + COINS_MS : at, 350));
      const rows = person(
        name,
        who,
        stand,
        served ? "happy" : "sad",
        holdsUp
          ? [walking(meters, walk), { ...reach(up, OPEN_WRIST), arm: true, lift: LIFT * taken }]
          : [
              arm,
              // A wave takes over the paying arm too, so with change it waits for that arm. One who
              // carries boxes does not swing them, and one who would have to wave the bag does not.
              ...(served && !boxes && !(bag && place.carries?.includes(name))
                ? [waving(name, at + (changed ? COINS_MS + REACH_MS : 80), 1 - walk)]
                : []),
              walking(meters, walk),
            ],
        // The other of two has free hands, and waves.
        served ? [waving(place.pairs?.[name]?.with ?? name, at + 80, 1 - walk)] : [],
      );
      if (name === "Ibu") {
        things.push(basketOn(model, rows));
      }
      if (!served) {
        return;
      }
      const arc = 0.2 * Math.sin(Math.PI * taken);
      const carries = (part: string, from: Vec3, to: Vec3, turn: number, size: number) => {
        const [x, y, z] = mixVec3(from, to, taken);
        things.push(
          put(part, [x, y + arc, z], {
            turn: facing(turn * taken),
            size: mix(1, size, taken),
          }),
        );
      };
      // On top of the hand, not in the middle of it.
      const [px, palmAt, pz] = atHand(rows);
      const py = holdsUp ? palmAt + ON_PALM : palmAt;
      if (bag) {
        let carried: Vec3 = [px, py - 0.3, pz];
        if (name === "Ibu") {
          const [x, y, z] = basketAt(model, rows);
          carried = [x, y + 0.07, z];
        } else if (big) {
          // The palm has the big item, so the bag hangs from the other hand.
          const [x, y, z] = pointOn(rows, other, otherPalm);
          carried = [x, y - 0.3, z];
        } else if (holdsUp) {
          // On the palm, or on the boxes.
          carried = [px, py + boxes * BOX_HIGH * CARRIED, pz];
        }
        const size = name === "Ibu" ? 0.8 : 0.9;
        carries("Bag", over(place.bag.given, COUNTER), carried, stand.turn, size);
      }
      if (big) {
        // Further out than the palm, clear of their own face, and low while they turn around, as it
        // would cross the face.
        const angle = (stand.turn * Math.PI) / 180;
        const low = BIG_DIP * Math.sin(Math.PI * ramp(going, 0, 0.25));
        const palmed: Vec3 = [
          px + BIG_OUT * Math.cos(angle),
          palmAt - low,
          pz - BIG_OUT * Math.sin(angle),
        ];
        carries(big, over(present(place.big, "a big item").at, COUNTER), palmed, 0, BIG_CARRIED);
      }
      // Turned, so that the narrow side is to the body. They stand on the palm, or hang by their
      // bows, one under the other: in the free hand, or else in the other.
      const [hx, hy, hz] = bag ? pointOn(rows, other, otherPalm) : [px, py, pz];
      for (let i = 0; i < boxes; i++) {
        const under = (boxes - 1 - i) * BOX_HIGH * CARRIED;
        const hangs: Vec3 = [hx, hy - BOW * CARRIED - (boxes - 1) * BOX_HIGH * CARRIED + under, hz];
        const stands: Vec3 = [px, py + i * BOX_HIGH * CARRIED, pz];
        carries("Kotak", boxAt(i), holdsUp ? stands : hangs, stand.turn + 90, CARRIED);
      }
    };

    // One in the queue. After 0:00 they wave, and walk back to where they came from.
    const waits = (name: string, who: Person) => {
      const { stand, walk } = comes(who);
      if (closedAt === undefined) {
        return person(name, who.index, stand, "calm", [walk]);
      }
      const going = goingFrom(closedAt, lag(GOODBYE_MS));
      const [x, y] = stand.at;
      const [right, away] = place.home;
      const { meters, ...gone } = walkOn([stand.at, [x + right, y + away]], going, stand.turn);
      const how = ramp(going, 0, 0.08);
      const acts = [waving(name, closedAt + who.index * 90, 1 - how), walking(meters, how)];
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
        // The arm goes back from the note, and comes out empty as the drawer opens.
        ...(step === "take" ? [reach(1 - after(takenAt, REACH_MS))] : []),
        ...(step === "open"
          ? [reach(after(present(takenAt, "a time") + TAKE_MS, REACH_MS), OPEN_WRIST)]
          : []),
      ]);
      // The notes with their numbers, with change, and else the one without. Those of 100 are in
      // front.
      const { payment } = shift.customer;
      const notes = payment === null ? ["Note"] : notesOf(payment).map((value) => `Uang${value}`);
      const spread = Math.min(1, WIDEST / (notes.length - 1));
      if (phase === "paying") {
        const grip = place.hands?.[name] ?? 1;
        for (const [i, note] of notes.entries()) {
          const fanned = i * spread;
          // No further aside than the second of two, or nothing holds it.
          const fan = {
            turn: fanned * FAN.turn,
            aside: Math.min(1, fanned) * FAN.aside,
            behind: fanned * FAN.behind,
          };
          things.push(noteIn(model, rows, note, { ...fan, hand: grip }).note);
        }
      }
      // It slides to the counter, and lies there, its number to the child, until it is in the drawer.
      if (step === "take" && place.change) {
        const slid = fastStart(after(takenAt, 350));
        const [left, front] = place.change.note;
        for (const [i, note] of notes.entries()) {
          // Each lies back from the one before and a little under it. Both numbers of two are free.
          const fanned = i * spread;
          const lies: Spot = [left - fanned * 0.05, front + fanned * SECOND];
          const [x, y, z] = mixVec3(
            over(HANDED, COUNTER + 0.13),
            over(lies, COUNTER + 0.008 - fanned * 0.004),
            slid,
          );
          const size = notes.length > 1 ? 2.1 : 2.4;
          things.push(put(note, [x, y, z], { turn: flat(-8 + fanned * 14), size }));
        }
      }
      return rows;
    };

    const nameOf = (index: number) => {
      const { regular } = customerAt(stage, shift.seed, index);
      return present(place.looks[regular], regular);
    };
    // With reduced motion they are gone as soon as the next one is here.
    const seen = ({ hold, changed }: NonNullable<Moments["departure"]>) =>
      still ? hold : Math.max(hold + WALK_MS, lag(hold, changed) + LEAVE_MS);
    const people = peopleOf(page, shift, moments, time, still, true);
    // One who gave up on the way to the station is still walking to it.
    const coming = people.some(({ index, to }) => index === departure?.index && to === "station");
    if (!report && departure && !coming && time - departure.at < seen(departure)) {
      leaves(nameOf(departure.index), departure.index);
    }
    // The next one comes at once, also while the last one takes their change.
    const rushed =
      !still &&
      departure !== undefined &&
      departure.index !== here &&
      (departure.hold === 0 || (departure.changed && departure.hold < WALK_MS));
    for (const one of report ? [] : people) {
      if (one.index === departure?.index && !coming) {
        continue;
      }
      let who = one;
      if (rushed) {
        // In a rush the one who leaves goes close by, behind the work table, so they wait longer.
        const wait = rush ? TABLE_ROOM_MS : ROOM_MS;
        who = { ...one, walked: inOut(progress(time, arrivedAt + wait, STEP_MS)) };
      }
      // The market's queue starts far from the edge, so one who comes to it takes longer.
      if (place.change && !still && one.from === stood) {
        who = { ...one, walked: inOut(progress(time, arrivedAt, ENTER_MS)) };
      }
      // The crowd comes as "Serbu!" does, the one for the farthest place first, so none passes another.
      if (rush && here === rush.from && customer.rush && who.index > here) {
        const to = who.to === "station" || who.to === "left" ? 0 : who.to;
        const walked = still ? 1 : progress(time, arrivedAt + to * STAGGER_MS, CROWD_MS);
        // Not there yet: they would all stand on one spot past the edge.
        if (walked === 0) {
          continue;
        }
        who = { ...who, from: stood, walked };
      }
      const name = nameOf(who.index);
      // During the choice nobody is served, and the shift shows the front of the left queue.
      const served = who.index === here && phase !== "choosing";
      let act = who.index > here ? waits : buys;
      if (who.trail && !served) {
        act = lines;
      }
      const rows = act(name, who);
      if (name === "Ibu") {
        things.push(basketOn(model, rows));
      }
    }

    // Those who are too many after the rush turn around, and walk out where they came in.
    if (!report && thinning && !still) {
      for (let at = behind + 1; at < stood; at++) {
        const going = progress(time, arrivedAt + (stood - 1 - at) * STAGGER_MS, CROWD_MS);
        if (going < 1) {
          const from = onWayIn(at) ?? present(place.queue[at], "a place in the queue");
          const { meters, ...stand } = walkOn([from.at, place.enters.at], going, from.turn);
          const walk = walking(meters, ramp(going, 0, 0.1));
          person(nameOf(here + at), here + at, stand, "calm", [walk]);
        }
      }
    }

    // Tala waves at the first one of the day, and at everyone who paid.
    const { served = false, at: leftAt } = departure ?? {};
    const thanks =
      phase === "paying" ||
      phase === "change" ||
      (served && time - present(leftAt, "a time") < GOODBYE_MS);
    person("Tala", 5, place.tala, thanks ? "happy" : "calm", [
      ...(departure ? [] : [waving("Tala", arrivedAt)]),
      ...(served && leftAt !== undefined ? [waving("Tala", leftAt + 200)] : []),
    ]);

    // Nenek helps from the second wrong total, or wrong change, until the right one, and then walks
    // back. The guided first customer of 1-1 finds her there already, and the one of 2-1 sees her
    // come as the drawer opens. She stays until they leave.
    const guides = isGuiding(shift, step);
    const there = guides && shift.customer.payment === null;
    const helping = isHelping(shift.customer);
    // When the help of one customer ended.
    const doneWith = (one: typeof customer, paidAt?: number, goneAt?: number) => {
      if (one.changeMisses >= 2) {
        return goneAt;
      }
      return one.misses >= 2 ? (paidAt ?? goneAt) : undefined;
    };
    let doneAt =
      misses >= 2 || shift.customer.changeMisses >= 2
        ? doneWith(shift.customer, payingAt, leftAt)
        : departure && doneWith(departure.customer, departure.payingAt, departure.at);
    if (shift.options.guided && departure?.index === 0 && (shift.index === 0 || misses < 2)) {
      doneAt = departure.at;
    }
    const helps = report || guides || helping;
    const since = reportAt ?? (helps ? helpAt : doneAt);
    const done = there ? 1 : inOut(after(since, HELP_MS));
    const { meters, ...stand } = helps
      ? walkOn(place.helping, done, place.nenek.turn, 0)
      : walkOn(place.helping.toReversed(), doneAt === undefined ? 1 : done, 0, place.nenek.turn);
    // She points at the goods as she starts to help, and not into the wave of Tala.
    const showsAt = there && misses < 2 ? arrivedAt + WAVE_MS : (helpAt ?? time) + HELP_MS;
    const shows = helps && !report && !still ? frames(showsAt) : 0;
    // With reduced motion, one still pose of the cheer.
    const cheer = solvedAt === undefined || still ? 0 : frames(solvedAt);
    person("Nenek", 8, stand, helps ? "happy" : "calm", [
      walking(meters, Math.min(ramp(done, 0, 0.1), 1 - ramp(done, 0.85, 1))),
      {
        move: "Ask",
        frame: shows,
        how: ramp(shows, 0, 6) * (1 - ramp(shows, ASK_FRAMES - 6, ASK_FRAMES)),
      },
      ...(solvedAt === undefined
        ? []
        : [{ move: "Cheer", frame: cheer, how: still ? 1 : ramp(cheer, 0, 8), repeats: true }]),
    ]);

    const { trays } = place;
    const slots = trays ? slotsFor(items.length, trays) : [];
    const crowded = slots.length > 3;
    const bagAt = crowded ? place.bag.packs : place.bag.waits;
    things.push(
      ...slots.map((slot) => ({
        part: partOf(model, "Tray"),
        rows: rowsOf(compose(over(slot, COUNTER), facing(0), sized(trays?.size ?? 1))),
      })),
    );
    // The goods stand on their trays, and hop into the bag once the total is right.
    if (trays && (phase === "paying" || (phase === "asking" && isStocked(moments, time)))) {
      for (const [i, { kind }] of items.entries()) {
        const { part, size, lean = 0 } = present(place.goods[kind], kind);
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

    // The boxes and the bag of the one at the station. A box that closed comes from the table to the
    // counter. Tala hands the bag over when the goods are in.
    const atStation = !report && (departure?.index !== here || !served);
    const packing = isPacking(shift, moments, time);
    const theirs = holds(shift.customer, packing ? isBoxClosed(moments, time) : undefined);
    if (atStation && theirs.boxes) {
      const { table } = place;
      const { packedAt } = moments;
      const closed = phase === "packing" && packedAt !== undefined ? packedAt + BOX_MS : payingAt;
      const [bx] = present(place.boxes, "a place for boxes");
      const { y: edge, up } = present(table, "a table");
      const from: Vec3 = [bx, up, -(edge - 0.3)];
      for (let i = 0; i < theirs.boxes; i++) {
        const come = closed === undefined ? 1 : inOut(after(closed, BOX_MOVE_MS, i * 90));
        const [x, y, z] = mixVec3(from, boxAt(i), come);
        things.push(put("Kotak", [x, y + 0.3 * Math.sin(Math.PI * come), z]));
      }
    }
    // The big item comes from the table once the total is right, and waits for the change.
    const big = bigOf(shift.customer);
    if (big && atStation && (phase === "paying" || phase === "change")) {
      const [bx, by] = present(place.big, "a big item").at;
      const { y: edge, up } = present(place.table, "a table");
      const come = inOut(after(payingAt, BOX_MOVE_MS));
      // From under its place and low, or it would cross Nenek's face on the way.
      const [x, y, z] = mixVec3([bx, up - 0.45, -(edge - 0.3)], over([bx, by], COUNTER), come);
      things.push(put(big, [x, y + 0.1 * Math.sin(Math.PI * come), z]));
    }
    const out = crowded ? fastStart(after(payingAt, 160)) * Number(phase === "paying") : 1;
    if (theirs.bag && out > 0 && atStation && phase !== "choosing") {
      const given = phase === "paying" || phase === "change" ? inOut(after(payingAt, 380, 380)) : 0;
      const [x, y, z] = mixVec3(over(bagAt, COUNTER), over(place.bag.given, COUNTER), given);
      things.push(put("Bag", [x, y + 0.45 * Math.sin(Math.PI * given), z], { size: out }));
    }

    // The money that was taken: two notes, one on the other.
    if (!report && departure && isPaidShown(moments, time)) {
      const slid = fastStart(after(departure.at, 350));
      for (const [i, angle] of [-14, 12].entries()) {
        const lies = over(bagAt, COUNTER + 0.006 + i * 0.01);
        const [x, y, z] = mixVec3(over(HANDED, COUNTER + 0.13), lies, slid);
        things.push(put("Note", [x, y, z], { turn: flat(angle), size: 1.15 }));
      }
    }

    // Where a shop always has a sign, it is left out while words need its room: on a small phone,
    // while Nenek speaks, and in a stage with a rush, whose announcements are there.
    const noSign = place.sign !== undefined && (!layout.wide || rush !== undefined || helps);
    const room = roomOf(model, place, stage, { wide: layout.wide, over: noSign });
    things.push(...room, ...oyenOf(model, still ? 0 : time / 1000));
    if (place.cake?.stage === stage) {
      // The newest tier drops in as the one who was served leaves.
      const dropping = departure?.served && shift.served <= TIERS.length ? departure.at : undefined;
      const fall = dropping === undefined ? 0 : DROP * (1 - inOut(after(dropping, DROP_MS)));
      things.push(...cakeOf(model, place.cake.at, shift.served, fall));
    }
    if (place.shopSign) {
      // Only one who counts uncovers a word, and it falls as they are served. It speeds up.
      const counted = departure?.served && isCounted(departure.customer);
      const down = counted ? after(departure.at, CLOTH_MS) ** 2 : 1;
      things.push(...signOf(model, place.shopSign, shift.served, down));
    }

    // The market's street shows also from the counter. In 2-4 the queue is all the crowd there is.
    if (stage !== "2-4" && (!close || place.change)) {
      const long = lengthOf(place.stroll);
      for (const [i, name] of ["Villager_1", "Villager_2"].entries()) {
        // One behind the other. With reduced motion they stand on the path.
        const since = still ? 6000 : (time + 5000 - i * 900) % STROLL_EVERY;
        const walked = Math.max(0, (since / 1000) * STROLL_SPEED);
        if (walked < long) {
          const stand = walkOn(place.stroll, still ? 0.62 - i * 0.07 : walked / long, 0);
          person(name, 11 + i, stand, "happy", still ? [] : [walking(walked, 1)]);
        }
      }
    }
    return things;
  };
}
