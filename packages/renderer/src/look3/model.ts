// The model of the village look, written by design/3d/warung-look-3/scripts/export3.py.
// It is a .glb whose numbers are stored the way gzip shrinks them best: one column after the other,
// each number as the difference from the one before, and for 16 bits the low bytes before the high.
import type { Camera } from "../3d/camera";
import {
  hasFields,
  isListOf,
  isMissingOr,
  isNumber,
  isNumbers,
  isString,
  isVec3,
  isVec4,
} from "../3d/guards";
import type { Guard } from "../3d/guards";
import type { Quat, Vec3 } from "../3d/math";
import { present } from "../present";

// Bytes of a vertex: place, normal, color with the dark of its corner, look and picture, place in
// the picture, bones and their weights.
export const STRIDE = 36;
export const OFFSETS = {
  position: 0,
  normal: 12,
  color: 16,
  kind: 20,
  uv: 24,
  bones: 28,
  weights: 32,
};
// Steps of a place in a picture from one edge to the other.
export const UV_STEPS = 2048;
const TURN_STEPS = 32_767;
// The move of the hips is stored four times as large.
const HIP_SCALE = 4;

export type Part = {
  // Its part of the indices.
  readonly first: number;
  readonly count: number;
  readonly min: Vec3;
  readonly max: Vec3;
  // How thick its outline is, in meters. 0: none.
  readonly line: number;
};
export type Bone = { readonly name: string; readonly parent: number; readonly head: Vec3 };
export type Move = {
  readonly first: number;
  readonly count: number;
  // Frames of 1/24 second between two of its keys.
  readonly step: number;
};
export type Look3Model = {
  readonly vertices: ArrayBuffer;
  readonly indices: Uint32Array<ArrayBuffer>;
  readonly parts: ReadonlyMap<string, Part>;
  // Seven numbers for each kind of material: the color of its shade, from which light to which it
  // goes from shade to lit, its light edge, and its painted highlight.
  readonly looks: ReadonlyArray<ReadonlyArray<number>>;
  // The ground first, then the layers of 512 x 512, with the faces last.
  readonly pictures: ReadonlyArray<Blob>;
  // The first layer with a face.
  readonly faces: number;
  readonly bones: ReadonlyArray<Bone>;
  readonly moves: ReadonlyMap<string, Move>;
  // For each key: a turn for each bone, then the move of the hips.
  readonly keys: Float32Array;
  readonly people: ReadonlyMap<string, { readonly part: Part; readonly scale: number }>;
  readonly cameras: ReadonlyMap<string, Camera>;
  readonly places: ReadonlyMap<string, Place>;
  readonly sun: Vec3;
};
export type Place = { readonly position: Vec3; readonly rotation: Quat; readonly scale: number };

type Stored = {
  first: number;
  count: number;
  vertex: number;
  vertices: number;
  step: number;
  middle: Vec3;
  min: Vec3;
  max: Vec3;
  line: number;
};
type Person = {
  mesh: string;
  scale: number;
  // Other clothes on the same body: colors and pictures, each from and to.
  colors?: ReadonlyArray<ReadonlyArray<number>>;
  layers?: ReadonlyArray<ReadonlyArray<number>>;
};
const STREAMS = [
  "position",
  "normal",
  "color",
  "kind",
  "uv",
  "bones",
  "weights",
  "index",
  "moves",
] as const;
type Streams = { [K in (typeof STREAMS)[number]]: number };
type File = {
  bufferViews: ReadonlyArray<{ byteOffset: number; byteLength: number }>;
  // Without a `bufferView` it is the picture of the model that this one borrows from.
  images: ReadonlyArray<{ name: string; mimeType: string; bufferView?: number }>;
  extras: {
    looks: ReadonlyArray<ReadonlyArray<number>>;
    meshes: Record<string, Stored>;
    vertices: number;
    skinned: number;
    indices: number;
    streams: Streams;
    bones: ReadonlyArray<Bone>;
    moves: Record<string, Move>;
    people: Record<string, Person>;
    cameras: Record<string, Camera>;
    places: Record<string, Place>;
    sun: Vec3;
  };
};

const isRecordOf =
  <T>(isItem: Guard<T>): Guard<Record<string, T>> =>
  (value): value is Record<string, T> =>
    typeof value === "object" && value !== null && Object.values(value).every(isItem);

const isFile = hasFields<File>({
  bufferViews: isListOf(hasFields({ byteOffset: isNumber, byteLength: isNumber })),
  images: isListOf(
    hasFields<File["images"][number]>({
      name: isString,
      mimeType: isString,
      bufferView: isMissingOr(isNumber),
    }),
  ),
  extras: hasFields<File["extras"]>({
    looks: isListOf(isNumbers),
    meshes: isRecordOf(
      hasFields<Stored>({
        first: isNumber,
        count: isNumber,
        vertex: isNumber,
        vertices: isNumber,
        step: isNumber,
        middle: isVec3,
        min: isVec3,
        max: isVec3,
        line: isNumber,
      }),
    ),
    vertices: isNumber,
    skinned: isNumber,
    indices: isNumber,
    streams: hasFields<Streams>({
      position: isNumber,
      normal: isNumber,
      color: isNumber,
      kind: isNumber,
      uv: isNumber,
      bones: isNumber,
      weights: isNumber,
      index: isNumber,
      moves: isNumber,
    }),
    bones: isListOf(hasFields<Bone>({ name: isString, parent: isNumber, head: isVec3 })),
    moves: isRecordOf(hasFields<Move>({ first: isNumber, count: isNumber, step: isNumber })),
    people: isRecordOf(
      hasFields<Person>({
        mesh: isString,
        scale: isNumber,
        colors: isMissingOr(isListOf(isNumbers)),
        layers: isMissingOr(isListOf(isNumbers)),
      }),
    ),
    cameras: isRecordOf(hasFields<Camera>({ position: isVec3, rotation: isVec4, yfov: isNumber })),
    places: isRecordOf(hasFields<Place>({ position: isVec3, rotation: isVec4, scale: isNumber })),
    sun: isVec3,
  }),
});

const MAGIC = 0x46_54_6c_67;

function fail(what: string): never {
  throw new Error(`Cannot read the village model: ${what}`);
}

// 8-bit columns of `rows` numbers.
function bytes(stored: Uint8Array, columns: number) {
  const rows = stored.length / columns;
  const values = new Uint8Array(stored.length);
  for (let column = 0; column < columns; column++) {
    let sum = 0;
    for (let row = 0; row < rows; row++) {
      sum += stored[column * rows + row] ?? 0;
      values[row * columns + column] = sum;
    }
  }
  return values;
}

function words(stored: Uint8Array, columns: number) {
  const rows = stored.length / columns / 2;
  const values = new Int16Array(rows * columns);
  for (let column = 0; column < columns; column++) {
    const low = column * rows * 2;
    let sum = 0;
    for (let row = 0; row < rows; row++) {
      sum += (stored[low + row] ?? 0) + ((stored[low + rows + row] ?? 0) << 8);
      values[row * columns + column] = sum;
    }
  }
  return values;
}

const partOf = ({ count, min, max, line }: Stored, first: number): Part => ({
  first,
  count,
  min,
  max,
  line,
});

// What a model draws of its own place, and never of the one it borrows from.
const PLACE = new Set(["World", "Casters", "Ground", "Counter"]);

// The corners and triangles of `own` behind those of `base`, and its parts and people moved with them.
function append(base: Look3Model, own: Look3Model) {
  const vertices = new Uint8Array(base.vertices.byteLength + own.vertices.byteLength);
  vertices.set(new Uint8Array(base.vertices));
  vertices.set(new Uint8Array(own.vertices), base.vertices.byteLength);
  const before = base.vertices.byteLength / STRIDE;
  const indices = new Uint32Array(base.indices.length + own.indices.length);
  indices.set(base.indices);
  indices.set(
    own.indices.map((index) => index + before),
    base.indices.length,
  );
  const after = (part: Part): Part => ({ ...part, first: part.first + base.indices.length });
  return {
    vertices: vertices.buffer,
    indices,
    parts: [...own.parts].map(([name, part]) => [name, after(part)] as const),
    people: [...own.people].map(
      ([name, { part, scale }]) => [name, { part: after(part), scale }] as const,
    ),
  };
}

// The people, the things and the movements of `base`, in the place of `own`. `base` may be joined itself:
// a model of people borrows from those before it, and the place comes last, with the cameras and the sun.
function join(base: Look3Model, own: Look3Model): Look3Model {
  const added = append(base, own);
  return {
    ...own,
    vertices: added.vertices,
    indices: added.indices,
    parts: new Map([...[...base.parts].filter(([name]) => !PLACE.has(name)), ...added.parts]),
    bones: base.bones,
    moves: base.moves,
    keys: base.keys,
    people: new Map([...base.people, ...added.people]),
    places: new Map([...base.places, ...own.places]),
  };
}

// What the file has of its own, with the pictures that it borrows from `base`.
function decode(file: ArrayBuffer, base?: Look3Model): Look3Model {
  const head = new DataView(file);
  if (file.byteLength < 28 || head.getUint32(0, true) !== MAGIC) {
    fail("not a .glb");
  }
  const length = head.getUint32(12, true);
  const start = 28 + length;
  if (start > file.byteLength || start + head.getUint32(20 + length, true) > file.byteLength) {
    fail("the file is cut off");
  }
  const json: unknown = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, length)));
  if (!isFile(json)) {
    return fail("the JSON misses a field");
  }
  const { bufferViews, images, extras } = json;
  const view = (index: number) => {
    const { byteOffset, byteLength } = bufferViews[index] ?? fail(`no part ${index}`);
    return new Uint8Array(file, start + byteOffset, byteLength);
  };
  const { streams, meshes, people } = extras;
  const stored = Object.entries(meshes);
  const dressed = Object.entries(people).filter(([, { colors }]) => colors);
  const meshOf = (name: string) => meshes[name] ?? fail(`no mesh ${name}`);
  const more = (of: "count" | "vertices") =>
    dressed.reduce((sum, [, { mesh }]) => sum + meshOf(mesh)[of], 0);

  const vertices = new ArrayBuffer((extras.vertices + more("vertices")) * STRIDE);
  const floats = new Float32Array(vertices);
  const small = new Uint8Array(vertices);
  const shorts = new Int16Array(vertices);
  const position = words(view(streams.position), 3);
  const normal = bytes(view(streams.normal), 3);
  const color = bytes(view(streams.color), 4);
  const kind = bytes(view(streams.kind), 2);
  const uv = words(view(streams.uv), 2);
  const bones = bytes(view(streams.bones), 4);
  const weights = bytes(view(streams.weights), 4);
  // Only people have bones, and they come last.
  const still = extras.vertices - extras.skinned;
  for (const [, { vertex, vertices: count, step, middle }] of stored) {
    for (let i = vertex; i < vertex + count; i++) {
      const to = i * STRIDE;
      for (let axis = 0; axis < 3; axis++) {
        floats[to / 4 + axis] = (position[i * 3 + axis] ?? 0) * step + (middle[axis] ?? 0);
      }
      small.set(normal.subarray(i * 3, i * 3 + 3), to + OFFSETS.normal);
      small.set(color.subarray(i * 4, i * 4 + 4), to + OFFSETS.color);
      small.set(kind.subarray(i * 2, i * 2 + 2), to + OFFSETS.kind);
      shorts[(to + OFFSETS.uv) / 2] = uv[i * 2] ?? 0;
      // A picture starts at its top, and the model counts from the bottom.
      shorts[(to + OFFSETS.uv) / 2 + 1] = UV_STEPS - (uv[i * 2 + 1] ?? 0);
      if (i >= still) {
        const from = (i - still) * 4;
        small.set(bones.subarray(from, from + 4), to + OFFSETS.bones);
        small.set(weights.subarray(from, from + 4), to + OFFSETS.weights);
      } else {
        // One bone that carries the whole thing.
        small[to + OFFSETS.weights] = 255;
      }
    }
  }

  // An index says how far it lies behind the highest one so far.
  const steps = view(streams.index);
  const indices = new Uint32Array(extras.indices + more("count"));
  for (const [, { first, count, vertex }] of stored) {
    let highest = 0;
    for (let i = first; i < first + count; i++) {
      const back = (steps[i] ?? 0) + ((steps[extras.indices + i] ?? 0) << 8);
      indices[i] = vertex + highest - back;
      highest += back === 0 ? 1 : 0;
    }
  }

  let nextVertex = extras.vertices;
  let nextIndex = extras.indices;
  const wear = (mesh: Stored, { colors = [], layers = [] }: Person): Part => {
    const from = mesh.vertex * STRIDE;
    const to = nextVertex * STRIDE;
    small.copyWithin(to, from, from + mesh.vertices * STRIDE);
    for (let at = to; at < to + mesh.vertices * STRIDE; at += STRIDE) {
      const now = small.subarray(at + OFFSETS.color, at + OFFSETS.color + 3);
      const other = colors.find((pair) => now.every((value, i) => value === pair[i]));
      if (other) {
        now.set(other.slice(3));
      }
      const layer = at + OFFSETS.kind + 1;
      small[layer] = layers.find(([before]) => before === small[layer])?.[1] ?? small[layer] ?? 0;
    }
    for (let i = 0; i < mesh.count; i++) {
      indices[nextIndex + i] = (indices[mesh.first + i] ?? 0) - mesh.vertex + nextVertex;
    }
    const part = partOf(mesh, nextIndex);
    nextVertex += mesh.vertices;
    nextIndex += mesh.count;
    return part;
  };

  const parts = new Map(stored.map(([name, mesh]) => [name, partOf(mesh, mesh.first)]));
  const columns = extras.bones.length * 4 + 3;
  const keys = Float32Array.from(words(view(streams.moves), columns), (value, i) => {
    const hips = i % columns >= columns - 3;
    return value / (hips ? TURN_STEPS * HIP_SCALE : TURN_STEPS);
  });
  return {
    vertices,
    indices,
    parts,
    looks: extras.looks,
    pictures: images.map(({ name, mimeType, bufferView }, i) =>
      bufferView === undefined
        ? (base?.pictures[i] ?? fail(`no picture ${name}`))
        : new Blob([view(bufferView)], { type: mimeType }),
    ),
    // Without the ground, which is no layer.
    faces: images.findIndex(({ name }) => name.startsWith("face-")) - 1,
    bones: extras.bones,
    moves: new Map(Object.entries(extras.moves)),
    keys,
    people: new Map(
      Object.entries(people).map(([name, person]) => {
        const mesh = meshOf(person.mesh);
        const part = person.colors
          ? wear(mesh, person)
          : present(parts.get(person.mesh), person.mesh);
        return [name, { part, scale: person.scale }];
      }),
    ),
    cameras: new Map(Object.entries(extras.cameras)),
    places: new Map(Object.entries(extras.places)),
    sun: extras.sun,
  };
}

/** Throws on a file that it cannot read. A model that borrows needs the one it borrows from. */
export function readLook3(file: ArrayBuffer, base?: Look3Model): Look3Model {
  const own = decode(file, base);
  return base ? join(base, own) : own;
}

/**
 * Adds the people of a file that borrows from the village alone to a world of any chain. Each list of
 * looks and pictures starts with that of the village, so only what the file adds moves.
 */
export function addPerson(world: Look3Model, village: Look3Model, file: ArrayBuffer): Look3Model {
  const own = decode(file, village);
  // A look and a picture of the file's own go behind those of the world, and their numbers with them.
  const bytes = new Uint8Array(own.vertices);
  const move = (at: number, theirs: number, ours: number) => {
    const number = bytes[at] ?? 0;
    if (number >= theirs) {
      bytes[at] = number + ours - theirs;
    }
  };
  for (let at = OFFSETS.kind; at < bytes.length; at += STRIDE) {
    move(at, village.looks.length, world.looks.length);
    // The ground is a picture and no layer, on both sides.
    move(at + 1, village.pictures.length - 1, world.pictures.length - 1);
  }
  const added = append(world, own);
  return {
    ...world,
    vertices: added.vertices,
    indices: added.indices,
    parts: new Map([...world.parts, ...added.parts]),
    people: new Map([...world.people, ...added.people]),
    looks: [...world.looks, ...own.looks.slice(village.looks.length)],
    pictures: [...world.pictures, ...own.pictures.slice(village.pictures.length)],
  };
}

// Decoded once and kept, because a phone may drop the graphics and need them again.
export const decodePictures = ({ pictures }: Look3Model): Promise<Array<ImageBitmap>> =>
  Promise.all(
    pictures.map((picture) =>
      createImageBitmap(picture, { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" }),
    ),
  );
