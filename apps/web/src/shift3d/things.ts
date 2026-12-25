// What the 3D scene holds at a moment of the shift: each mesh and where it is. All movement is a
// function of the shift, its moments and the game clock, so a pause freezes it.
import { customerAt } from "@laris/game/customer";
import type { Look } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import type { ItemKind, StageId } from "@laris/game/stages";
import type { Model, ModelNode } from "@laris/renderer/3d/glb";
import {
  add,
  apply,
  compose,
  mix,
  mixTurns,
  mixVec3,
  multiply,
  multiplyTurns,
  NO_MOVE,
  NO_SCALE,
  NO_TURN,
  turnAround,
} from "@laris/renderer/3d/math";
import type { Mat4, Quat, Vec3 } from "@laris/renderer/3d/math";
import { worldsOf } from "@laris/renderer/3d/pose";
import type { Pose } from "@laris/renderer/3d/pose";
import type { Drawn } from "@laris/renderer/3d/renderer";
import { fastStart, inOut, thereAndBack } from "@laris/renderer/easing";
import { present } from "../present";
import type { Layout } from "../shift/layout";
import { isPaidShown, isStocked } from "../shift/moments";
import type { Moments } from "../shift/moments";
import { isNenekThere, NENEK_MS, peopleOf, progress } from "../shift/people";
import type { Person, Spot } from "../shift/people";
import { nodeOf } from "./layout";

const LOOKS: Partial<Record<Look, string>> = { kid: "Kid", ibu: "Ibu", bapak: "Bapak" };
const GOODS: Partial<Record<ItemKind, string>> = {
  egg: "Egg",
  noodles: "Noodles",
  soap: "Soap",
  soySauce: "SoySauce",
};
// Drawn where the shift puts them, each with its shadow.
const TEMPLATES = [...Object.values(GOODS), "Bag", "Note", "Money_Pile"];

const RIGHT: Vec3 = [1, 0, 0];
const UP: Vec3 = [0, 1, 0];
const FRONT: Vec3 = [0, 0, 1];
const degrees = (angle: number) => (angle * Math.PI) / 180;
// As in the design, a positive angle turns clockwise on the screen.
const clockwise = (angle: number) => turnAround(FRONT, -degrees(angle));
const pitch = (angle: number) => turnAround(RIGHT, degrees(angle));

// 0 before `from`, 1 after `to`, and smooth between them.
const ramp = (value: number, from: number, to: number) =>
  inOut(Math.min(1, Math.max(0, (value - from) / (to - from))));

// Past the left edge of every camera, with a raised hand.
const LEFT_X = -3.2;
const STEPS = 4;

const meshOf = (node: ModelNode) => present(node.mesh, `the mesh of ${node.name}`);

const FACES = { calm: "Face_Calm", sad: "Face_Sad", happy: "Face_Happy" };

type Place = Pick<ModelNode, "translation" | "rotation" | "scale">;

// How much of each thing the arms do, from 0 to 1. `hang` is down behind the counter.
type Arms = {
  readonly hangLeft: number;
  readonly hangRight: number;
  // The left hand, which is on the right of the screen.
  readonly pay: number;
  readonly wave: number;
};

const shadowAt = (node: ModelNode, place: Mat4, offset: Vec3, fade = 1): Drawn => ({
  mesh: meshOf(node),
  world: multiply(place, compose(offset, node.rotation, node.scale)),
  fade,
});

export function createThings(model: Model, stage: StageId) {
  const at = (name: string) => nodeOf(model, name);
  // Each node and all under it.
  const treeOf = (root: string) => {
    const kept = new Map<number, number>();
    const nodes: Array<ModelNode> = [];
    for (const [index, node] of model.nodes.entries()) {
      const parent = node.parent === undefined ? undefined : kept.get(node.parent);
      if (node.name !== root && parent === undefined) {
        continue;
      }
      kept.set(index, nodes.length);
      nodes.push(
        node.name === root
          ? // Placed by the pose alone.
            { ...node, parent, translation: NO_MOVE, rotation: NO_TURN, scale: NO_SCALE }
          : { ...node, parent },
      );
    }
    present(nodes[0], root);
    return nodes;
  };
  const people = new Map(
    [...Object.values(LOOKS), "Nenek"].map((name) => [name, treeOf(name)] as const),
  );
  const templates = new Map(
    [...TEMPLATES, "Person", "Hand"].map((name) => {
      const shadow = at(`Shadow_${name}`);
      const good = name === "Person" || name === "Hand" ? undefined : at(name);
      return [name, { good, shadow }] as const;
    }),
  );
  const away = new Set([
    ...[...people.values()].flat().map(({ name }) => name),
    ...TEMPLATES,
    ...[...templates.values()].map(({ shadow }) => shadow.name),
  ]);

  const station = at("Place_Station");
  const queue = [at("Place_Queue_1"), at("Place_Queue_2")];
  const offstage = at("Place_Offstage");
  const left: Place = {
    translation: [LEFT_X, 0, station.translation[2]],
    rotation: station.rotation,
    scale: station.scale,
  };
  const spotOf = (spot: Spot): Place => {
    if (spot === "station") {
      return station;
    }
    return spot === "left" ? left : (queue[spot] ?? offstage);
  };
  const nenekAt = at("Place_Nenek");
  const bagWaiting = at("Place_Bag_Waiting");
  const bagGiven = at("Place_Bag_Given");
  const noteAt = at("Place_Note");
  const pileAt = at("Place_Pile");
  const slots = new Map(
    [2, 3, 5].flatMap((count) =>
      Array.from({ length: count }, (_, i) => {
        const name = `Slot_${count}_${i + 1}`;
        return [name, at(name)] as const;
      }),
    ),
  );

  // Where the two ground shadows lie under one who stands at the station.
  const [x, y, z, w] = station.rotation;
  const inStation = (node: ModelNode): Vec3 => {
    const [sx, sy, sz] = node.translation;
    const [px, py, pz] = station.translation;
    const [lx, ly, lz] = apply(compose(NO_MOVE, [-x, -y, -z, w], NO_SCALE), [
      sx - px,
      sy - py,
      sz - pz,
      0,
    ]);
    return [lx, ly, lz];
  };
  const personShadow = present(templates.get("Person"), "a shadow").shadow;
  const handShadow = present(templates.get("Hand"), "a shadow").shadow;
  const underFeet = inStation(personShadow);
  const underHand = inStation(handShadow);

  // A template at a place: the good, and its shadow as far from it as in the model.
  const put = (
    things: Array<Drawn>,
    name: string,
    { translation, rotation, scale }: Place,
    lift = 0,
  ) => {
    const { good, shadow } = present(templates.get(name), name);
    const { translation: foot, ...stands } = present(good, name);
    const offset: Vec3 = [
      shadow.translation[0] - foot[0],
      shadow.translation[1] - foot[1],
      shadow.translation[2] - foot[2],
    ];
    const place = compose(translation, rotation, scale);
    things.push(
      {
        mesh: meshOf(present(good, name)),
        world: multiply(place, compose([0, lift, 0], stands.rotation, stands.scale)),
      },
      {
        mesh: meshOf(shadow),
        world: multiply(place, compose(offset, shadow.rotation, shadow.scale)),
        fade: 1 - 4 * lift,
      },
    );
  };

  const body = (
    things: Array<Drawn>,
    name: string,
    mood: Person["mood"],
    { translation, rotation, scale }: Place,
    arms: Arms,
    { breath, lids, swing }: { breath: number; lids: number; swing: number },
  ) => {
    const { hangLeft, hangRight, pay, wave } = arms;
    const poses = new Map<string, Pose>([
      [name, { move: translation, turn: rotation, scale }],
      // Paying, they lean in: the note is out of reach of a straight arm.
      [`${name}_Body`, { turn: pitch(12 * pay), scale: [1, breath, 1] }],
      [`${name}_Head`, { turn: clockwise(4 * wave) }],
      [`${name}_Eyes`, { scale: [1, lids, 1] }],
      [
        `${name}_Arm_L`,
        {
          turn: multiplyTurns(turnAround(UP, degrees(5 * pay)), pitch(-20 * pay - 10 * wave)),
        },
      ],
      [
        `${name}_Forearm_L`,
        {
          turn: multiplyTurns(clockwise(wave * swing), pitch(75 * hangLeft + 5 * pay - 105 * wave)),
        },
      ],
      [`${name}_Forearm_R`, { turn: pitch(75 * hangRight) }],
    ]);
    const nodes = present(people.get(name), name);
    const worlds = worldsOf(nodes, poses);
    const face = `${name}_${FACES[mood]}`;
    for (const [index, node] of nodes.entries()) {
      if (node.mesh && (!node.name.startsWith(`${name}_Face_`) || node.name === face)) {
        things.push({ mesh: node.mesh, world: present(worlds[index], node.name) });
      }
    }
    const place = compose(translation, rotation, scale);
    const [hx, hy, hz] = underHand;
    things.push(
      shadowAt(personShadow, place, underFeet),
      shadowAt(handShadow, place, [hx, hy, hz], (1 - hangLeft) * (1 - pay) * (1 - wave)),
      shadowAt(handShadow, place, [-hx, hy, hz], 1 - hangRight),
    );
  };

  return (
    layout: Layout,
    shift: Shift,
    moments: Moments,
    time: number,
    still: boolean,
  ): Array<Drawn> => {
    const seconds = time / 1000;
    const { phase, items } = shift.customer;
    const { departure, closedAt, payingAt, helpAt } = moments;
    // From 0 to 1, `ms` after `since`. With reduced motion it is over at once.
    const after = (since: number | undefined, ms: number) => {
      if (since === undefined) {
        return 1;
      }
      return still ? Number(time >= since) : progress(time, since, ms);
    };
    const wave = (period: number, offset = 0) =>
      still ? 0 : 2 * inOut(thereAndBack((seconds + offset) / period)) - 1;
    const lively = (who: number) => {
      // Each one starts at a different moment, so they do not move together.
      const blink = (((((seconds + who * 1.7) / 4.6) % 1) + 1) % 1) - 0.95;
      return {
        breath: still ? 1 : 1 + 0.014 * inOut(thereAndBack((seconds + who * 1.3) / 3.2)),
        lids: still || blink < 0 ? 1 : 1 - 0.9 * thereAndBack(blink / 0.05),
        swing: still ? 0 : -7 + 19 * inOut(thereAndBack(seconds / 0.7)),
      };
    };

    const poses = new Map<string, Pose>([
      ["Oyen_Tail", { turn: clockwise(still ? 0 : 2 + 7 * wave(2.4)) }],
      ["Sachets_Pink", { turn: clockwise(1.6 * wave(4)) }],
      ["Sachets_Green", { turn: clockwise(1.6 * wave(4, 0.6)) }],
    ]);
    const worlds = worldsOf(model.nodes, poses);
    const things: Array<Drawn> = [];
    for (const [index, { name, mesh }] of model.nodes.entries()) {
      if (mesh && !away.has(name)) {
        things.push({ mesh, world: present(worlds[index], name) });
      }
    }

    // How far the one who left has moved from the station, for the bag that goes with them.
    let gone: Vec3 | undefined;
    for (const person of peopleOf(layout, shift, moments, time, still)) {
      const { index, mood, walked, home } = person;
      const from = spotOf(person.from);
      const to = spotOf(person.to);
      const [hx, , hz] = offstage.translation;
      const [qx, , qz] = present(queue[0], "the queue").translation;
      const translation = add(mixVec3(from.translation, to.translation, walked), [
        (hx - qx) * home,
        0,
        (hz - qz) * home,
      ]);
      const size = mix(from.scale[0], to.scale[0], walked);

      // Faces the way they go, with a small bob and sway, and turns back as they arrive.
      const way = home > 0 ? home : walked;
      const leaving = home > 0 || person.to === "left";
      const towards = Math.sign(home > 0 ? hx - qx : to.translation[0] - from.translation[0]);
      const turned = ramp(way, 0, 0.2) * (leaving ? 1 : 1 - ramp(way, 0.65, 1));
      const step = way > 0 && way < 1 ? Math.sin(way * STEPS * Math.PI) : 0;
      const rotation: Quat = multiplyTurns(
        clockwise(2.5 * step),
        multiplyTurns(
          turnAround(UP, degrees(55 * towards * turned)),
          mixTurns(from.rotation, to.rotation, walked),
        ),
      );
      const place = {
        translation: add(translation, [0, 0.04 * Math.abs(step), 0]),
        rotation,
        scale: [size, size, size] as const,
      };

      let arms: Arms;
      if (index === departure?.index) {
        const served = departure.served;
        const waved = served ? after(departure.at, 200) : 0;
        // As far as the hand with the note had come.
        const paid =
          served && departure.payingAt !== undefined
            ? fastStart(still ? 1 : progress(departure.at, departure.payingAt, 300))
            : 0;
        // Behind the counter before they walk.
        const down = ramp(walked, 0, 0.25);
        arms = {
          hangLeft: served ? 0 : down,
          hangRight: down,
          pay: paid * (1 - waved),
          wave: waved,
        };
        const [px, py, pz] = station.translation;
        gone = [translation[0] - px, translation[1] - py, translation[2] - pz];
      } else if (index > shift.index) {
        // In the queue the hands are down, and one comes up to wave at closing time.
        const waving = closedAt === undefined ? 0 : after(closedAt, 200);
        arms = { hangLeft: 1 - waving, hangRight: 1, pay: 0, wave: waving };
      } else {
        // The hands come up before they reach the counter.
        const down = 1 - ramp(walked, 0.7, 1);
        const out = phase === "paying" ? fastStart(after(payingAt, 300)) : 0;
        arms = { hangLeft: down, hangRight: down, pay: out, wave: 0 };
      }
      const { regular } = customerAt(stage, shift.seed, index);
      body(things, present(LOOKS[regular], regular), mood, place, arms, lively(index));
    }

    if (isNenekThere(shift, moments.stepOf?.(shift, moments, time))) {
      // In from the right. The guide of 1-1 is there from the start.
      const come = fastStart(after(helpAt, NENEK_MS));
      body(
        things,
        "Nenek",
        "calm",
        { ...nenekAt, translation: add(nenekAt.translation, [1.7 * (1 - come), 0, 0]) },
        { hangLeft: 0, hangRight: 0, pay: 0, wave: 0 },
        lively(0.4),
      );
    }

    if (phase === "asking" && isStocked(moments, time)) {
      for (const [i, { kind }] of items.entries()) {
        const name = `Slot_${items.length}_${i + 1}`;
        const lift = !still && time < (moments.pressed.get(i) ?? 0) ? 0.06 : 0;
        put(things, present(GOODS[kind], kind), present(slots.get(name), name), lift);
      }
    }

    // The bag that leaves with the one who paid.
    if (departure?.served && gone) {
      put(things, "Bag", { ...bagGiven, translation: add(bagGiven.translation, gone) });
    }
    // The bag for the one at the station: Oyen pushes it across once the total is right.
    if (departure?.index !== shift.index || !departure.served) {
      const pushed = phase === "asking" || phase === "gaveUp" ? 0 : fastStart(after(payingAt, 350));
      put(things, "Bag", {
        ...bagWaiting,
        translation: mixVec3(bagWaiting.translation, bagGiven.translation, pushed),
        rotation: mixTurns(bagWaiting.rotation, bagGiven.rotation, pushed),
      });
    }

    if (phase === "paying") {
      // Held out from a little further back, with the hand.
      const out = fastStart(after(payingAt, 300));
      put(things, "Note", {
        ...noteAt,
        translation: add(noteAt.translation, [0, 0, -0.14 * (1 - out)]),
      });
    }

    if (departure && isPaidShown(moments, time)) {
      // Slides from where the note was held.
      const slid = fastStart(after(departure.at, 350));
      put(things, "Money_Pile", {
        ...pileAt,
        translation: mixVec3(noteAt.translation, pileAt.translation, slid),
      });
    }

    return things;
  };
}
