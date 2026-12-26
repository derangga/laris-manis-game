import { expect, test } from "bun:test";
import { customerAt } from "@laris/game/customer";
import { project, viewProjection } from "@laris/renderer/3d/camera";
import { OFFSETS, readLook3, STRIDE } from "@laris/renderer/look3/model";
import type { Part } from "@laris/renderer/look3/model";
import { pointOn } from "@laris/renderer/look3/moves";
import type { Drawn3 } from "@laris/renderer/look3/renderer";
import { layoutFor } from "../shift/layout";
import { GOODBYE_MS, WALK_MS } from "../shift/moments";
import { cameraAt, viewsOf } from "./camera";
import { partOf } from "./figures";
import { along, HELPING, LEAVING, lengthOf, walkOn, WARUNG } from "./places";
import { played } from "./played";
import { createThings } from "./things";

const model = readLook3(
  await Bun.file(new URL("../world/village.glb", import.meta.url)).arrayBuffer(),
);
const base = layoutFor(844, 390, 3);
const size = { width: base.scene, height: base.view.height };
const things = createThings(model, "1-2", WARUNG);
const cameras = viewsOf(model, WARUNG);
const bodyOf = (name: string) => model.people.get(name)!.part;
const has = (all: ReadonlyArray<Drawn3>, part: Part) => all.filter((one) => one.part === part);
const NAMES = { ibu: "Ibu", kid: "Kid", bapak: "Bapak" } as const;
const nameAt = (seed: number, index: number) =>
  NAMES[customerAt("1-2", seed, index).regular as keyof typeof NAMES];

test("with reduced motion nobody walks, waves, breathes or blinks", () => {
  const seen = new Map<string, string>();
  for (const { shift, moments, now } of played(50)) {
    const drawn = things(base, shift, moments, now, true);
    // One picture for each state of the shift: only that changes who stands where.
    const { departure, closedAt, payingAt, arrivedAt } = moments;
    const { phase, misses } = shift.customer;
    const gone = departure && now - departure.at >= departure.hold;
    const home = closedAt !== undefined && now - closedAt >= GOODBYE_MS;
    const stocked = now - arrivedAt >= WALK_MS;
    const paid = departure && now - departure.at < Math.max(departure.hold, WALK_MS);
    const patience = drawn.find(({ part }) => part === bodyOf(nameAt(42, shift.index)))?.mood;
    const state = [shift.index, phase, misses, payingAt, gone, home, stocked, paid, patience];
    const picture = JSON.stringify(drawn.map(({ rows, mood }) => [[...rows], mood]));
    const key = JSON.stringify([...state, closedAt]);
    expect(seen.get(key) ?? picture, key).toBe(picture);
    expect(drawn.every(({ mood }) => mood !== "blink")).toBe(true);
    seen.set(key, picture);
  }
  expect(seen.size).toBeGreaterThan(20);
});

test("without it they breathe, and a pause holds everything still", () => {
  const [first] = [...played(700)].slice(4);
  const { shift, moments, now } = first!;
  const at = (time: number) => things(base, shift, moments, time, false);
  expect(at(now)).toEqual(at(now));
  expect(at(now)).not.toEqual(at(now + 400));
});

test.each(["1-1", "1-2", "1-4"] as const)(
  "a customer of %s gets the goods and the bag",
  (stage) => {
    const shown = createThings(model, stage, WARUNG);
    const trays = stage === "1-4" ? 5 : 3;
    const goods = new Set(
      ["Egg", "Noodles", "Soap", "SoySauce"].map((name) => partOf(model, name)),
    );
    const bag = partOf(model, "Bag");
    const note = partOf(model, "Note");
    let carried = 0;
    for (const { shift, moments, now } of played(50, stage)) {
      const drawn = shown(base, shift, moments, now, false);
      const { phase, items } = shift.customer;
      const onTrays = drawn.filter(({ part }) => goods.has(part)).length;
      if (phase === "asking") {
        expect(onTrays).toBe(now - moments.arrivedAt >= WALK_MS ? items.length : 0);
      }
      if (phase === "paying" && now - moments.payingAt! > 800) {
        expect(onTrays).toBe(0);
        expect(has(drawn, note)).toHaveLength(1);
      }
      expect(has(drawn, partOf(model, "Tray"))).toHaveLength(trays);
      // Beside five trays there is no room for it until the total is right.
      if (stage === "1-2") {
        expect(has(drawn, bag).length).toBeGreaterThan(0);
      }
      const { departure } = moments;
      if (
        departure?.served &&
        departure.index === shift.index &&
        now - departure.at > 400 &&
        now - departure.at < GOODBYE_MS + WALK_MS
      ) {
        // From the side of the counter to the hand, which hangs lower.
        expect(has(drawn, bag)).toHaveLength(1);
        expect(has(drawn, bag)[0]!.rows[7]).toBeLessThan(0.62);
        carried++;
      }
    }
    expect(carried).toBeGreaterThan(5);
  },
);

const groundOf = (drawn: ReadonlyArray<Drawn3>, name: string) => {
  const [body] = has(drawn, bodyOf(name));
  return body && ([body.rows[3]!, -body.rows[11]!] as const);
};
const apart = (a: readonly [number, number], b: readonly [number, number]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

test.each([0, 1] as const)(
  "Nenek guides the first customer of 1-1 from beside Tala, then walks back (%i)",
  (ahead) => {
    const shown = createThings(model, "1-1", WARUNG);
    let home = 0;
    let before = HELPING.at(-1)!;
    for (const { shift, moments, now } of played(50, "1-1", ahead)) {
      const drawn = shown(base, shift, moments, now, false);
      const at = groundOf(drawn, "Nenek")!;
      // Never a jump: at most 4 meters a second.
      expect(apart(at, before), `at ${now}`).toBeLessThan(0.2);
      before = at;
      if (shift.index === 0 && shift.customer.phase !== "leaving") {
        expect(apart(at, HELPING.at(-1)!), `at ${now}`).toBeLessThan(0.01);
        // The queue stays, although it makes room for her in 2D.
        const people = new Set([...model.people.values()].map(({ part }) => part));
        expect(drawn.filter(({ part }) => people.has(part)).length).toBeGreaterThanOrEqual(5);
      } else if (shift.index === 1 && shift.customer.misses < 2) {
        home = apart(at, HELPING[0]!);
      }
    }
    expect(home).toBeLessThan(0.01);
  },
);

test("in 1-3 the one who leaves walks, while the next one steps up", () => {
  const shown = createThings(model, "1-3", WARUNG);
  const bodies = new Set([...model.people.values()].map(({ part }) => part));
  let before: { readonly index: number; readonly at: readonly [number, number] } | undefined;
  let together = 0;
  let fastest = 0;
  for (const { shift, moments, now } of played(20, "1-3")) {
    const { departure } = moments;
    if (!departure || departure.index === shift.index || now - departure.at > 1300) {
      continue;
    }
    // The one who leaves is drawn first.
    const [{ rows }] = shown(base, shift, moments, now, false) as [Drawn3];
    const at = [rows[3]!, -rows[11]!] as const;
    if (before?.index === departure.index) {
      fastest = Math.max(fastest, apart(at, before.at) / 0.02);
      together++;
    }
    before = { index: departure.index, at };
    // With reduced motion they are gone at once, so nobody stands in the next one.
    const still = shown(base, shift, moments, now, true)
      .filter(({ part }) => bodies.has(part))
      .map((body) => [body.rows[3]!, -body.rows[11]!] as const);
    for (const [one, place] of still.entries()) {
      for (const other of still.slice(one + 1)) {
        expect(apart(place, other), `at ${now}`).toBeGreaterThan(0.3);
      }
    }
  }
  expect(together).toBeGreaterThan(100);
  expect(fastest).toBeLessThan(4);
});

test("a waving hand stays in the picture", () => {
  const hand = model.bones.findIndex(({ name }) => name === "hand.R");
  const { head } = model.bones[hand]!;
  const waved = new Set<string>();
  for (const { shift, moments, now } of played(40)) {
    const { departure } = moments;
    if (!departure?.served || now - departure.at > 1200 || departure.index !== shift.index) {
      continue;
    }
    const name = nameAt(42, departure.index);
    const [body] = has(things(base, shift, moments, now, false), bodyOf(name));
    const at = pointOn(body!.rows, hand, [head[0] * 1.15, head[1], head[2]]);
    // Only a raised hand.
    if (at[1] > 0.75) {
      waved.add(name);
      const view = viewProjection(cameraAt(cameras, shift, moments, now, false), size);
      expect(project(view, at, size).x, `${name} at ${now - departure.at}`).toBeGreaterThan(8);
    }
  }
  expect(waved.size).toBeGreaterThan(1);
});

test("the money is between the thumb and the fingers", () => {
  const view = new DataView(model.vertices);
  const note = partOf(model, "Note");
  const index = model.bones.findIndex(({ name }) => name === "hand.L");
  const wrist = model.bones[index]!.head;
  const held = new Set<string>();
  for (const { shift, moments, now } of played(200)) {
    if (shift.customer.phase !== "paying") {
      continue;
    }
    const name = nameAt(42, shift.index);
    held.add(name);
    const drawn = things(base, shift, moments, now, false);
    const { rows } = has(drawn, note)[0]!;
    const { part, rows: body } = has(drawn, bodyOf(name))[0]!;
    let thumb = false;
    for (const corner of model.indices.subarray(part.first, part.first + part.count)) {
      const at = corner * STRIDE;
      if (
        view.getUint8(at + OFFSETS.bones) !== index ||
        view.getUint8(at + OFFSETS.weights) < 200
      ) {
        continue;
      }
      const [x, y, z] = [0, 4, 8].map((axis) => view.getFloat32(at + axis, true)) as [
        number,
        number,
        number,
      ];
      const place = pointOn(body, index, [x, y, z]);
      // From the middle of the note: along it, up it, and out of its front.
      const [along = 0, up = 0, out = 0] = [0, 1, 2].map((column) => {
        const axis = [0, 4, 8].map((row) => rows[row + column]!);
        const away = [3, 7, 11].map((row, i) => place[i]! - rows[row]!);
        const long = axis.reduce((sum, one) => sum + one * one, 0);
        return axis.reduce((sum, one, i) => sum + one * away[i]!, 0) / long;
      });
      // The thumb is short, so whatever is 7 cm from the wrist is a finger.
      if (Math.hypot(x - wrist[0], y - wrist[1]) > 0.07) {
        expect(out, name).toBeLessThan(-0.0055);
      } else if (out > 0.0065 && Math.abs(along) < 0.1 && Math.abs(up) < 0.056) {
        thumb = true;
      }
    }
    expect(thumb, name).toBe(true);
  }
  expect(held.size).toBeGreaterThan(1);
});

test("the face shows the patience that is left", () => {
  const moods: Array<string> = [];
  for (const { shift, moments, now } of played(200)) {
    // The third one waits until it is over.
    if (shift.index === 2 && shift.customer.phase === "asking") {
      const name = nameAt(42, 2);
      const { mood = "" } = things(base, shift, moments, now, false).find(
        ({ part }) => part === bodyOf(name),
      )!;
      if (mood !== "blink" && moods.at(-1) !== mood) {
        moods.push(mood);
      }
    }
  }
  expect(moods).toEqual(["happy", "calm", "sad"]);
});

test("a way is walked from its start to its end, facing where it goes", () => {
  expect(along(LEAVING, 0).at).toEqual(LEAVING[0]!);
  const end = along(LEAVING, lengthOf(LEAVING) + 1);
  expect(end.at[0]).toBeCloseTo(-5.3, 5);
  // To the left.
  expect(end.turn).toBeLessThan(-80);
  // Whoever stays turns to where they look.
  expect(walkOn(HELPING, 0, -18, 0).turn).toBe(-18);
  expect(walkOn(HELPING, 1, -18, 0).turn).toBe(0);
});
