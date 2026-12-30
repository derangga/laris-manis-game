// A road of a map in the look of the village, measured along it in units of the 844 x 390 drawing,
// and in meters on the ground for a walk whose feet do not slip.
import { present } from "../present";
import type { Player } from "../save/check";

// The pictures of one gait of both children. To the right, then to the left: up the road, along it
// and down it.
export type Strip = {
  readonly src: Readonly<Record<Player, string>>;
  // Pictures in a row of the file.
  readonly columns: number;
  // Of one round, which is two steps.
  readonly pictures: number;
  // How far a child goes in one round, in meters on the ground.
  readonly stride: number;
};

export type Gait = "step" | "run";
export type Strips = Readonly<Record<Gait, Strip>>;

// The map of one world: its picture, and the way of the child over it.
export type VillageMapArt = {
  readonly picture: string;
  // The same for a tablet or a computer, which show it larger.
  readonly large: string;
  // x, y and the size of a child there.
  readonly way: ReadonlyArray<ReadonlyArray<number>>;
  readonly strip: Strips;
  // What moves on it, which gives back what stops it.
  readonly life?: () => Promise<{ default: (picture: HTMLImageElement) => () => void }>;
  // The crater of a volcano, where smoke rises from.
  readonly smoke?: readonly [x: number, y: number];
  // The background until the picture is in. Absent: sky and grass.
  readonly blank?: string;
};

// Where a point of the drawing lies on the ground, in meters. The camera of both maps, of
// design/3d/warung-look-3/scripts/mapkit.py.
function ground(x: number, y: number) {
  const down = (20 * Math.PI) / 180;
  const focus = 422 / Math.tan((17.5 * Math.PI) / 180);
  const [right, up] = [(x - 422) / focus, (195 - y) / focus];
  const far = 7.6 / (Math.sin(down) - up * Math.cos(down));
  return [right * far, (Math.cos(down) + up * Math.sin(down)) * far] as const;
}

type Lengths = ReadonlyArray<number>;
const length = (lengths: Lengths, index: number) => present(lengths[index], "a length");

// The same place in the other measure.
function convert(value: number, from: Lengths, to: Lengths) {
  const next = from.findIndex((far) => far > value);
  const i = next === -1 ? from.length - 1 : Math.max(1, next);
  const part = (value - length(from, i - 1)) / (length(from, i) - length(from, i - 1));
  return length(to, i - 1) + (length(to, i) - length(to, i - 1)) * Math.min(1, Math.max(0, part));
}

export type VillageRoadWay = ReturnType<typeof roadOf>;

/** `way` is what the script of the map wrote, and `spots` are the circles of its stages. */
export function roadOf(
  way: VillageMapArt["way"],
  spots: ReadonlyArray<readonly [x: number, y: number]>,
  // How far left of the first stage the child stands.
  firstLeft = 60,
) {
  const point = (index: number) => {
    const [x = 0, y = 0, scale = 1] = present(way[index], "a point of the road");
    return { x, y, scale };
  };
  // How far along the road each point is. Up the picture is farther than it looks.
  const units = [0];
  const meters = [0];
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [point(i - 1), point(i)];
    units.push(length(units, i - 1) + Math.hypot(b.x - a.x, (b.y - a.y) * 1.5));
    const [from, to] = [ground(a.x, a.y), ground(b.x, b.y)];
    meters.push(length(meters, i - 1) + Math.hypot(to[0] - from[0], to[1] - from[1]));
  }
  const end = length(units, way.length - 1);

  /** The place `distance` along the road. `slope` is above 0 where the road comes toward the player. */
  const at = (distance: number) => {
    const next = units.findIndex((far) => far > distance);
    const to = next === -1 ? way.length - 1 : Math.max(1, next);
    const [a, b] = [point(to - 1), point(to)];
    const part = Math.min(
      1,
      Math.max(0, (distance - length(units, to - 1)) / (length(units, to) - length(units, to - 1))),
    );
    const between = (from: number, till: number) => from + (till - from) * part;
    return {
      x: between(a.x, b.x),
      y: between(a.y, b.y),
      scale: between(a.scale, b.scale),
      slope: (b.y - a.y) / (b.x - a.x),
    };
  };

  return {
    at,
    // Where it ends, at the sign.
    end,
    // The dots on it, up to the gate.
    dots: Array.from({ length: Math.floor((end - 46) / 20) }, (_, i) => 30 + i * 20),
    // Where the child stands at each stage: on the road, left of its circle.
    stands: spots.map(([x], stage) => {
      let distance = 0;
      while (distance < end && at(distance).x < x - (stage ? 60 : firstLeft)) {
        distance++;
      }
      return distance;
    }),
    meters: (distance: number) => convert(distance, units, meters),
    units: (distance: number) => convert(distance, meters, units),
  };
}
