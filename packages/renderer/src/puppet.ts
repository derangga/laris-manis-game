import type { Sprite, Tile } from "./sprite";

type Pose = {
  // From the parent's origin, in the parent's units.
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
};

// A part without a tile only carries its children.
export type Part = Pose & {
  readonly tile: Tile | undefined;
  readonly parent: Part | undefined;
  // Hides the part and its children.
  hidden: boolean;
  // Written by worldSprites, and reused each time.
  readonly world: Pose & { readonly tile: Tile | undefined };
  shown: boolean;
};

export function createPart({
  tile,
  parent,
  x = 0,
  y = 0,
  rotation = 0,
  scaleX = 1,
  scaleY = 1,
}: Partial<Pose> & { tile?: Tile; parent?: Part }): Part {
  const pose = { x, y, rotation, scaleX, scaleY };
  return { ...pose, tile, parent, hidden: false, world: { ...pose, tile }, shown: true };
}

const hasTile = (world: Part["world"]): world is Part["world"] & { tile: Tile } =>
  world.tile !== undefined;

// Appends the visible parts to `out` in list order, which is the draw order.
// A parent comes before its children, in this call or an earlier one.
export function worldSprites(parts: ReadonlyArray<Part>, out: Array<Sprite>): Array<Sprite> {
  for (const part of parts) {
    const { parent, world } = part;
    part.shown = !part.hidden && (parent?.shown ?? true);
    if (!part.shown) {
      continue;
    }
    if (parent) {
      const from = parent.world;
      const x = part.x * from.scaleX;
      const y = part.y * from.scaleY;
      const cos = Math.cos(from.rotation);
      const sin = Math.sin(from.rotation);
      world.x = from.x + x * cos - y * sin;
      world.y = from.y + x * sin + y * cos;
      // A mirrored parent turns its child the other way. There is no skew, so scales just multiply.
      world.rotation = from.rotation + part.rotation * Math.sign(from.scaleX * from.scaleY);
      world.scaleX = from.scaleX * part.scaleX;
      world.scaleY = from.scaleY * part.scaleY;
    } else {
      world.x = part.x;
      world.y = part.y;
      world.rotation = part.rotation;
      world.scaleX = part.scaleX;
      world.scaleY = part.scaleY;
    }
    if (hasTile(world)) {
      out.push(world);
    }
  }
  return out;
}
