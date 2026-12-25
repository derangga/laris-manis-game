import type { ModelNode } from "./glb";
import { add, compose, multiply, multiplyTurns, NO_MOVE, NO_SCALE, NO_TURN } from "./math";
import type { Mat4, Quat, Vec3 } from "./math";

// What a part does on top of how it stands in Blender.
export type Pose = {
  readonly move?: Vec3;
  readonly turn?: Quat;
  readonly scale?: Vec3;
  // How much of a shadow is left, from 0 to 1.
  readonly fade?: number;
};
export type Poses = ReadonlyMap<string, Pose>;

// The place of every node in the world, in the order of `nodes`.
export function worldsOf(nodes: ReadonlyArray<ModelNode>, poses: Poses): ReadonlyArray<Mat4> {
  const worlds: Array<Mat4> = [];
  for (const { name, parent, translation, rotation, scale } of nodes) {
    const { move = NO_MOVE, turn = NO_TURN, scale: stretch = NO_SCALE } = poses.get(name) ?? {};
    const local = compose(add(translation, move), multiplyTurns(turn, rotation), [
      scale[0] * stretch[0],
      scale[1] * stretch[1],
      scale[2] * stretch[2],
    ]);
    const above = parent === undefined ? undefined : worlds[parent];
    worlds.push(above ? multiply(above, local) : local);
  }
  return worlds;
}
