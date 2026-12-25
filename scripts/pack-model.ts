// Makes the .glb that Blender exports small: bun scripts/pack-model.ts <in.glb> <out.glb>
// The result is read by readGlb only. Its format is described there.
import { chunksOf, PARTS, readGlb } from "../packages/renderer/src/3d/glb";
import { present } from "../packages/renderer/src/present";

// In meters. A vertex then moves less than 0.5 mm.
const STEP = 0.0005;

type Accessor = {
  bufferView: number;
  componentType: number;
  count: number;
  type: string;
  min?: ReadonlyArray<number>;
  max?: ReadonlyArray<number>;
};

const header = (...words: Array<number>) => new Uint8Array(new Uint32Array(words).buffer);

// The differences that readGlb adds up again.
function differences<T extends Int8Array | Int16Array | Uint16Array | Uint32Array>(
  values: T,
  stride: number,
) {
  const steps = values.slice();
  for (let i = stride; i < values.length; i++) {
    steps[i] = (values[i] ?? 0) - (values[i - stride] ?? 0);
  }
  return steps;
}

const padded = (bytes: Uint8Array, filler = 0) => {
  const out = new Uint8Array(Math.ceil(bytes.length / 4) * 4).fill(filler);
  out.set(bytes);
  return out;
};

export function packModel(file: ArrayBuffer): Uint8Array {
  // Throws on a file that the game cannot read, so the rest may trust it.
  readGlb(file);
  const { gltf, start } = chunksOf(file);
  if (gltf.meshes.some((mesh) => mesh.extras)) {
    return new Uint8Array(file);
  }

  const accessorAt = (index: number) => present(gltf.accessors[index], "accessor");
  const read = (index: number) => {
    const { bufferView, byteOffset = 0, componentType, count, type } = accessorAt(index);
    const offset = start + (gltf.bufferViews[bufferView]?.byteOffset ?? 0) + byteOffset;
    const length = count * present(PARTS.get(type), type);
    if (componentType === 5126) {
      return new Float32Array(file, offset, length);
    }
    // readGlb has refused every other number type for a plain file.
    const Whole = componentType === 5125 ? Uint32Array : Uint16Array;
    return new Whole(file, offset, length);
  };

  const accessors: Array<Accessor> = [];
  const bufferViews: Array<{ buffer: 0; byteOffset: number; byteLength: number }> = [];
  const data: Array<Uint8Array> = [];
  let dataLength = 0;
  // Meshes of the same shape, as the people's, share their numbers.
  const stored = new Map<string, number>();
  const store = (
    values: ArrayBufferView,
    about: Omit<Accessor, "bufferView" | "byteOffset">,
  ): number => {
    const bytes = new Uint8Array(values.buffer, values.byteOffset, values.byteLength);
    const key = JSON.stringify(about) + Buffer.from(bytes).toString("base64");
    let index = stored.get(key);
    if (index === undefined) {
      index = accessors.push({ bufferView: bufferViews.length, ...about }) - 1;
      bufferViews.push({ buffer: 0, byteOffset: dataLength, byteLength: bytes.length });
      data.push(padded(bytes));
      dataLength += Math.ceil(bytes.length / 4) * 4;
      stored.set(key, index);
    }
    return index;
  };

  const meshes = gltf.meshes.map(({ primitives }) => {
    const boxes = primitives.map(({ attributes }) => accessorAt(attributes.POSITION));
    const min = [0, 1, 2].map((axis) => Math.min(...boxes.map((box) => box.min?.[axis] ?? 0)));
    const max = [0, 1, 2].map((axis) => Math.max(...boxes.map((box) => box.max?.[axis] ?? 0)));
    const middle = min.map((low, axis) => (low + (max[axis] ?? 0)) / 2);
    // Coarser only for a mesh too wide for 16 bits.
    const step = Math.max(STEP, ...max.map((high, axis) => (high - (min[axis] ?? 0)) / 65_534));
    // The box is rounded like the vertices, or one could lie just outside it.
    const rounded = (corner: ReadonlyArray<number>) =>
      corner.map((value, axis) => {
        const from = middle[axis] ?? 0;
        return from + Math.round((value - from) / step) * step;
      });
    return {
      extras: { step, middle },
      primitives: primitives.map(({ attributes, indices, material }) => {
        const { COLOR_0 } = attributes;
        const box = accessorAt(attributes.POSITION);
        const { count } = box;
        const positions = Int16Array.from(read(attributes.POSITION), (value, i) =>
          Math.round((value - (middle[i % 3] ?? 0)) / step),
        );
        const normals = Int8Array.from(read(attributes.NORMAL), (value) => Math.round(value * 127));
        const Corners = count > 65_536 ? Uint32Array : Uint16Array;
        const corners = Corners.from(read(indices));
        return {
          attributes: {
            POSITION: store(differences(positions, 3), {
              componentType: 5122,
              count,
              type: "VEC3",
              ...(box.min && { min: rounded(box.min) }),
              ...(box.max && { max: rounded(box.max) }),
            }),
            NORMAL: store(differences(normals, 3), { componentType: 5120, count, type: "VEC3" }),
            ...(COLOR_0 !== undefined && {
              COLOR_0: store(read(COLOR_0), {
                componentType: accessorAt(COLOR_0).componentType,
                count,
                type: "VEC4",
              }),
            }),
          },
          indices: store(differences(corners, 1), {
            componentType: count > 65_536 ? 5125 : 5123,
            count: corners.length,
            type: "SCALAR",
          }),
          material,
        };
      }),
    };
  });

  const json = padded(
    new TextEncoder().encode(
      JSON.stringify({
        asset: { version: "2.0" },
        scenes: [{ nodes: present(gltf.scenes[0], "scene").nodes }],
        nodes: gltf.nodes.map(({ name, children, mesh, camera, translation, rotation, scale }) => ({
          name,
          children,
          mesh,
          camera,
          translation,
          rotation,
          scale,
        })),
        cameras: gltf.cameras.map(({ perspective }) => ({
          perspective: { yfov: perspective.yfov },
        })),
        materials: gltf.materials.map(({ name, pbrMetallicRoughness }) => ({
          name,
          pbrMetallicRoughness: { baseColorFactor: pbrMetallicRoughness.baseColorFactor },
        })),
        meshes,
        accessors,
        bufferViews,
        buffers: [{ byteLength: dataLength }],
      }),
    ),
    // Spaces, as glTF asks for after JSON.
    32,
  );
  const size = 28 + json.length + dataLength;
  return Buffer.concat([
    header(0x46_54_6c_67, 2, size, json.length, 0x4e_4f_53_4a),
    json,
    header(dataLength, 0x00_4e_49_42),
    ...data,
  ]);
}

if (import.meta.main) {
  const [from, to] = Bun.argv.slice(2);
  if (!from || !to) {
    throw new Error("Usage: bun scripts/pack-model.ts <in.glb> <out.glb>");
  }
  const input = await Bun.file(from).arrayBuffer();
  const output = packModel(input);
  await Bun.write(to, output);
  const gzipped = Bun.gzipSync(new Uint8Array(output)).length;
  console.log(`${to}: ${input.byteLength} -> ${output.length} bytes, ${gzipped} gzipped`);
}
