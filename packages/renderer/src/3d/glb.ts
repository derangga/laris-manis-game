import type { Camera } from "./camera";
import { NO_MOVE, NO_SCALE, NO_TURN } from "./math";
import type { Quat, Vec3, Vec4 } from "./math";

// Position, normal and linear color with alpha.
export const FLOATS = 10;

export type Mesh = {
  // Its part of the indices.
  readonly first: number;
  readonly count: number;
  readonly kind: "lit" | "sky" | "shadow";
  readonly min: Vec3;
  readonly max: Vec3;
};

export type ModelNode = {
  readonly name: string;
  // An index in the same list.
  readonly parent: number | undefined;
  readonly translation: Vec3;
  readonly rotation: Quat;
  readonly scale: Vec3;
  readonly mesh: Mesh | undefined;
};

export type Model = {
  // A parent comes before its children.
  readonly nodes: ReadonlyArray<ModelNode>;
  readonly cameras: ReadonlyMap<string, Camera>;
  readonly vertices: Float32Array<ArrayBuffer>;
  readonly indices: Uint32Array<ArrayBuffer>;
};

// The part of glTF 2.0 that Blender writes for this scene.
type Accessor = {
  bufferView: number;
  byteOffset?: number;
  componentType: number;
  count: number;
  type: string;
  min?: ReadonlyArray<number>;
  max?: ReadonlyArray<number>;
};
type BufferView = { byteOffset?: number; byteStride?: number };
type Primitive = {
  attributes: { POSITION: number; NORMAL: number; COLOR_0?: number };
  indices: number;
  material: number;
};
// Written by scripts/pack-model.ts on each mesh of a packed file. A position is a whole number of
// `step`s from `middle`, a normal is 8-bit, and these and the indices are stored as the difference
// from the one before, which gzip shrinks far better.
type Packed = { step: number; middle: Vec3 };
type GltfMesh = { primitives: ReadonlyArray<Primitive>; extras?: Packed };
type GltfNode = {
  name: string;
  children?: ReadonlyArray<number>;
  mesh?: number;
  camera?: number;
  translation?: Vec3;
  rotation?: Quat;
  scale?: Vec3;
};
type Gltf = {
  accessors: ReadonlyArray<Accessor>;
  bufferViews: ReadonlyArray<BufferView>;
  cameras: ReadonlyArray<{ perspective: { yfov: number } }>;
  materials: ReadonlyArray<{ name: string; pbrMetallicRoughness: { baseColorFactor?: Vec4 } }>;
  meshes: ReadonlyArray<GltfMesh>;
  nodes: ReadonlyArray<GltfNode>;
  scenes: ReadonlyArray<{ nodes: ReadonlyArray<number> }>;
};

type Guard<T> = (value: unknown) => value is T;

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null;
const isNumber = (value: unknown): value is number => typeof value === "number";
const isString = (value: unknown): value is string => typeof value === "string";
const isListOf =
  <T>(isItem: Guard<T>): Guard<ReadonlyArray<T>> =>
  (value): value is ReadonlyArray<T> =>
    Array.isArray(value) && value.every(isItem);
const isNumbers = isListOf(isNumber);
const isVec3 = (value: unknown): value is Vec3 => isNumbers(value) && value.length === 3;
const isVec4 = (value: unknown): value is Vec4 => isNumbers(value) && value.length === 4;
const isMissingOr =
  <T>(isValue: Guard<T>): Guard<T | undefined> =>
  (value): value is T | undefined =>
    value === undefined || isValue(value);
const hasFields =
  <T extends object>(guards: { readonly [K in keyof T]-?: Guard<T[K]> }): Guard<T> =>
  (value): value is T => {
    if (!isObject(value)) {
      return false;
    }
    const fields = new Map<string, unknown>(Object.entries(value));
    return Object.entries<Guard<unknown>>(guards).every(([key, isValue]) =>
      isValue(fields.get(key)),
    );
  };

const isGltf = hasFields<Gltf>({
  accessors: isListOf(
    hasFields<Accessor>({
      bufferView: isNumber,
      byteOffset: isMissingOr(isNumber),
      componentType: isNumber,
      count: isNumber,
      type: isString,
      min: isMissingOr(isNumbers),
      max: isMissingOr(isNumbers),
    }),
  ),
  bufferViews: isListOf(
    hasFields<BufferView>({
      byteOffset: isMissingOr(isNumber),
      byteStride: isMissingOr(isNumber),
    }),
  ),
  cameras: isListOf(hasFields({ perspective: hasFields({ yfov: isNumber }) })),
  materials: isListOf(
    hasFields<Gltf["materials"][number]>({
      name: isString,
      pbrMetallicRoughness: hasFields<{ baseColorFactor?: Vec4 }>({
        baseColorFactor: isMissingOr(isVec4),
      }),
    }),
  ),
  meshes: isListOf(
    hasFields<GltfMesh>({
      extras: isMissingOr(hasFields<Packed>({ step: isNumber, middle: isVec3 })),
      primitives: isListOf(
        hasFields<Primitive>({
          attributes: hasFields<Primitive["attributes"]>({
            POSITION: isNumber,
            NORMAL: isNumber,
            COLOR_0: isMissingOr(isNumber),
          }),
          indices: isNumber,
          material: isNumber,
        }),
      ),
    }),
  ),
  nodes: isListOf(
    hasFields<GltfNode>({
      name: isString,
      children: isMissingOr(isNumbers),
      mesh: isMissingOr(isNumber),
      camera: isMissingOr(isNumber),
      translation: isMissingOr(isVec3),
      rotation: isMissingOr(isVec4),
      scale: isMissingOr(isVec3),
    }),
  ),
  scenes: isListOf(hasFields({ nodes: isNumbers })),
});

const MAGIC = 0x46_54_6c_67;
const JSON_CHUNK = 0x4e_4f_53_4a;
const BIN_CHUNK = 0x00_4e_49_42;
export const PARTS: ReadonlyMap<string, number> = new Map([
  ["SCALAR", 1],
  ["VEC3", 3],
  ["VEC4", 4],
]);

function fail(what: string): never {
  throw new Error(`Cannot read the .glb: ${what}`);
}

const at = <T>(list: ReadonlyArray<T>, index: number, what: string): T =>
  list[index] ?? fail(`no ${what} ${index}`);

// Also for scripts/pack-model.ts.
export function chunksOf(file: ArrayBuffer) {
  const data = new DataView(file);
  if (file.byteLength < 28 || data.getUint32(0, true) !== MAGIC || data.getUint32(4, true) !== 2) {
    fail("not a glTF 2.0 file");
  }
  const length = data.getUint32(12, true);
  const second = 20 + length;
  if (data.getUint32(16, true) !== JSON_CHUNK || second + 8 > file.byteLength) {
    fail("no JSON");
  }
  const binLength = data.getUint32(second, true);
  if (data.getUint32(second + 4, true) !== BIN_CHUNK || second + 8 + binLength > file.byteLength) {
    fail("no data, or the file is cut off");
  }
  const json: unknown = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, length)));
  return { gltf: isGltf(json) ? json : fail("the JSON misses a field"), start: second + 8 };
}

// Adds up stored differences, `stride` numbers apart. A sum wraps around as its typed array does.
function sums(
  steps: ReturnType<typeof Float32Array.from> | Int8Array | Int16Array | Uint16Array | Uint32Array,
  stride: number,
) {
  const values = steps.slice();
  for (let i = stride; i < values.length; i++) {
    values[i] = (values[i] ?? 0) + (values[i - stride] ?? 0);
  }
  return values;
}

// 8-bit normals, made of length 1 again.
function unit(stored: ArrayLike<number>) {
  const normals = Float32Array.from(stored);
  for (let i = 0; i < normals.length; i += 3) {
    const normal = normals.subarray(i, i + 3);
    const length = Math.hypot(...normal);
    normal.set(normal.map((value) => value / length));
  }
  return normals;
}

/** Throws on a file that it cannot read. */
export function readGlb(file: ArrayBuffer): Model {
  const { gltf, start } = chunksOf(file);

  const read = (index: number, type: string) => {
    const accessor = at(gltf.accessors, index, "accessor");
    const view = at(gltf.bufferViews, accessor.bufferView, "buffer view");
    if (accessor.type !== type || view.byteStride !== undefined) {
      fail(`accessor ${index} is not a plain ${type}`);
    }
    const offset = start + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    const length = accessor.count * (PARTS.get(type) ?? fail(type));
    switch (accessor.componentType) {
      case 5120:
        return new Int8Array(file, offset, length);
      case 5122:
        return new Int16Array(file, offset, length);
      case 5125:
        return new Uint32Array(file, offset, length);
      case 5123:
        return new Uint16Array(file, offset, length);
      case 5126:
        return new Float32Array(file, offset, length);
      default:
        return fail(`number type ${accessor.componentType}`);
    }
  };
  const readColors = (index: number) => {
    // Whole numbers stand for 0 to 1.
    const one = at(gltf.accessors, index, "accessor").componentType === 5126 ? 1 : 65_535;
    return Float32Array.from(read(index, "VEC4"), (value) => value / one);
  };

  const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
  const total = (indexOf: (primitive: Primitive) => number) =>
    primitives.reduce((sum, one) => sum + at(gltf.accessors, indexOf(one), "accessor").count, 0);
  const vertices = new Float32Array(total(({ attributes }) => attributes.POSITION) * FLOATS);
  const indices = new Uint32Array(total((primitive) => primitive.indices));
  let vertexCount = 0;
  let indexCount = 0;

  // All colors of a mesh go in one draw call, so each vertex carries its color.
  const meshes = gltf.meshes.map((mesh): Mesh => {
    const first = indexCount;
    let kind: Mesh["kind"] = "lit";
    let min: Vec3 = [Infinity, Infinity, Infinity];
    let max: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const primitive of mesh.primitives) {
      const { POSITION, NORMAL, COLOR_0 } = primitive.attributes;
      const material = at(gltf.materials, primitive.material, "material");
      if (material.name === "sky" || material.name === "shadow") {
        kind = material.name;
      }
      const box = at(gltf.accessors, POSITION, "accessor");
      if (!isVec3(box.min) || !isVec3(box.max)) {
        return fail("a mesh without its box");
      }
      min = [
        Math.min(min[0], box.min[0]),
        Math.min(min[1], box.min[1]),
        Math.min(min[2], box.min[2]),
      ];
      max = [
        Math.max(max[0], box.max[0]),
        Math.max(max[1], box.max[1]),
        Math.max(max[2], box.max[2]),
      ];

      const packed = mesh.extras;
      let positions = read(POSITION, "VEC3");
      let normals = read(NORMAL, "VEC3");
      let corners = read(primitive.indices, "SCALAR");
      if (packed) {
        const { step, middle } = packed;
        positions = Float32Array.from(
          sums(positions, 3),
          (value, i) => value * step + (middle[i % 3] ?? 0),
        );
        normals = unit(sums(normals, 3));
        corners = sums(corners, 1);
      }
      const colors = COLOR_0 === undefined ? undefined : readColors(COLOR_0);
      const plain = material.pbrMetallicRoughness.baseColorFactor ?? [1, 1, 1, 1];
      for (let i = 0; i < box.count; i++) {
        const to = (vertexCount + i) * FLOATS;
        vertices.set(positions.subarray(i * 3, i * 3 + 3), to);
        vertices.set(normals.subarray(i * 3, i * 3 + 3), to + 3);
        vertices.set(colors?.subarray(i * 4, i * 4 + 4) ?? plain, to + 6);
      }
      const base = vertexCount;
      indices.set(
        Uint32Array.from(corners, (corner) => corner + base),
        indexCount,
      );
      vertexCount += box.count;
      indexCount += corners.length;
    }
    return { first, count: indexCount - first, kind, min, max };
  });

  const nodes: Array<ModelNode> = [];
  const cameras = new Map<string, Camera>();
  const visit = (index: number, parent: number | undefined) => {
    const node = at(gltf.nodes, index, "node");
    const { name, translation = NO_MOVE, rotation = NO_TURN, scale = NO_SCALE } = node;
    if (node.camera !== undefined) {
      const { yfov } = at(gltf.cameras, node.camera, "camera").perspective;
      cameras.set(name, { position: translation, rotation, yfov });
    }
    const mesh = node.mesh === undefined ? undefined : at(meshes, node.mesh, "mesh");
    const own = nodes.push({ name, parent, translation, rotation, scale, mesh }) - 1;
    for (const child of node.children ?? []) {
      visit(child, own);
    }
  };
  for (const root of at(gltf.scenes, 0, "scene").nodes) {
    visit(root, undefined);
  }
  return { nodes, cameras, vertices, indices };
}
