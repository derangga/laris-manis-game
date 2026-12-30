// Draws the village look with WebGPU, to compare it with the WebGL2 of renderer.ts on a phone. Only the
// dev page of the village uses it. See docs/3d-webgpu-plan.md.
import { viewProjection } from "../3d/camera";
import { apply, compose, mixVec3, NO_MOVE, NO_SCALE } from "../3d/math";
import type { Mat4 } from "../3d/math";
import { present } from "../present";
import { OFFSETS, STRIDE, UV_STEPS } from "./model";
import type { Look3Model } from "./model";
import { darkUnder, ROWS, rowsOf } from "./moves";
import {
  CORNER,
  createHems,
  EVENING_SKY,
  fitCanvas,
  LINE_BEHIND,
  LINE_COLOR,
  MOODS,
  MOVING_SIZE,
  pixelsPerPoint,
  SHINE,
  SKY,
  STILL,
  STILL_SIZE,
  sunView,
} from "./renderer";
import type { Drawn3, Look3Renderer, Site } from "./renderer";

type Placed = { readonly part: Drawn3["part"]; readonly at: number };
type Events = {
  readonly onLost: (why: string) => void;
  // WebGPU tells what was wrong after the call.
  readonly onError: (why: string) => void;
};

const SAMPLES = 4;
const DEPTH = "depth24plus";
const SHADOW = "depth16unorm";

// `h` is a number that may be less exact, as `mediump` is in WebGL. Many phones calculate faster with it.
const halves = (f16: boolean) =>
  f16
    ? "enable f16;\nalias h = f16;\nalias h3 = vec3h;\nalias h4 = vec4h;"
    : "alias h = f32;\nalias h3 = vec3f;\nalias h4 = vec4f;";

// All numbers of the things are in one list. A drawing starts at the instance where its thing starts:
// first its mood and the width of its line, then three rows for each bone.
const SKIN = `
@group(0) @binding(1) var<storage, read> list: array<vec4f>;
struct Vertex {
  @builtin(instance_index) thing: u32,
  @location(0) position: vec3f,
  @location(1) normal: vec4f,
  @location(2) color: vec4f,
  @location(3) kind: vec2u,
  @location(4) uv: vec2i,
  @location(5) bones: vec4u,
  @location(6) weights: vec4f,
}
fn rowOf(v: Vertex, row: u32) -> vec4f {
  let first = v.thing + 1 + row;
  return list[first + v.bones.x * 3] * v.weights.x + list[first + v.bones.y * 3] * v.weights.y
    + list[first + v.bones.z * 3] * v.weights.z + list[first + v.bones.w * 3] * v.weights.w;
}`;

// Where the floats of Scene start, in the order of the struct.
const AT = { view: 0, stillSun: 16, movingSun: 32, eye: 48, dusk: 51, toSun: 52, faces: 55 };
const SHINE_AT = 56;
const LOOKS_AT = 60;
const sceneOf = (looks: number) => `
struct Scene {
  view: mat4x4f,
  stillSun: mat4x4f,
  movingSun: mat4x4f,
  eye: vec3f,
  dusk: f32,
  toSun: vec3f,
  faces: f32,
  shine: vec3f,
  looks: array<vec4f, ${looks * 2}>,
}
@group(0) @binding(0) var<uniform> scene: Scene;`;

// The same light as fragmentOf in renderer.ts, where it is explained.
const mainOf = ({ lamp, shop }: Site, looks: number, f16: boolean) => `${halves(f16)}
${sceneOf(looks)}
${SKIN}
struct Seen {
  @builtin(position) place: vec4f,
  @location(0) world: vec3f,
  @location(1) normal: vec3f,
  @location(2) color: vec4f,
  @location(3) uv: vec2f,
  @location(4) still: vec3f,
  @location(5) moving: vec3f,
  @location(6) shade: vec4f,
  @location(7) edge: vec3f,
  @location(8) @interpolate(flat) layer: u32,
}
@vertex fn vertex(v: Vertex) -> Seen {
  let x = rowOf(v, 0);
  let y = rowOf(v, 1);
  let z = rowOf(v, 2);
  let at = vec4f(v.position, 1);
  var seen: Seen;
  seen.world = vec3f(dot(x, at), dot(y, at), dot(z, at));
  let n = v.normal.xyz;
  seen.normal = normalize(vec3f(dot(x.xyz, n), dot(y.xyz, n), dot(z.xyz, n)));
  seen.place = scene.view * vec4f(seen.world, 1);
  seen.color = v.color;
  let mood = select(vec2f(0), list[v.thing].xy, f32(v.kind.y) >= scene.faces);
  seen.uv = vec2f(v.uv) / ${UV_STEPS}.0 + mood;
  seen.layer = v.kind.y;
  let graze = 1.0 - max(dot(seen.normal, scene.toSun), 0.0);
  let above = vec4f(seen.world + seen.normal * (0.014 + 0.05 * graze * graze), 1);
  seen.still = (scene.stillSun * above).xyz;
  seen.moving = (scene.movingSun * above).xyz;
  seen.shade = scene.looks[v.kind.x * 2];
  seen.edge = scene.looks[v.kind.x * 2 + 1].xyz;
  return seen;
}

@group(1) @binding(0) var smooth4: sampler;
@group(1) @binding(1) var pictures: texture_2d_array<f32>;
@group(1) @binding(2) var nearer: sampler_comparison;
@group(1) @binding(3) var stillShadow: texture_depth_2d;
@group(1) @binding(4) var movingShadow: texture_depth_2d;
fn sunAt(map: texture_depth_2d, place: vec3f, size: f32) -> h {
  let off = abs(place.xy - 0.5);
  if (max(off.x, off.y) > 0.497) {
    return 1.0;
  }
  let a = vec2f(1.4, -0.5) / size;
  let b = vec2f(-a.y, a.x);
  return h(0.25 * (textureSampleCompareLevel(map, nearer, place.xy + a, place.z)
    + textureSampleCompareLevel(map, nearer, place.xy - a, place.z)
    + textureSampleCompareLevel(map, nearer, place.xy + b, place.z)
    + textureSampleCompareLevel(map, nearer, place.xy - b, place.z)));
}
@fragment fn fragment(seen: Seen) -> @location(0) vec4f {
  let picture = h4(textureSample(pictures, smooth4, seen.uv, seen.layer));
  let shade = h4(seen.shade);
  let edge = h3(seen.edge);
  var c = h3(seen.color.rgb) * (1.0 - picture.a) + picture.rgb;
  c *= c;
  let normal = normalize(h3(seen.normal));
  var light = 1.0186 * max(dot(normal, h3(scene.toSun)), 0.0);
  light *= min(sunAt(stillShadow, seen.still, ${STILL_SIZE}.0),
    sunAt(movingShadow, seen.moving, ${MOVING_SIZE}.0));
  let lit = smoothstep(shade.w, edge.x, light);
  c *= mix(shade.rgb, h3(1), lit);
  c *= mix(h3(1), h3(${CORNER}), h(seen.color.a));
  let back = scene.eye - seen.world;
  let far = length(back);
  let facing = 1.0 - sqrt(abs(dot(normal, h3(back / far))));
  c = mix(c, h3(1, 0.886, 0.659), smoothstep(h(0.35), h(0.95), facing) * lit * edge.y);
  c = mix(c, h3(1, 0.984, 0.916),
    smoothstep(h(0.955), h(0.975), dot(normal, h3(scene.shine))) * edge.z * (lit * 0.7 + 0.3));
  c = mix(c, h3(0.744, 0.857, 0.621), h(smoothstep(13.0, 30.0, far) * 0.55));
  let lamp = seen.world - vec3f(${lamp.join()});
  let shop = (seen.world - vec3f(${shop.join()})) * vec3f(0.75, 1, 1);
  let glow = h(exp(-dot(lamp, lamp) * 0.5) + exp(-dot(shop, shop) * 0.9));
  c *= mix(h3(1), h3(0.36, 0.25, 0.5) + h3(1.0, 0.62, 0.28) * glow, h(scene.dusk));
  return vec4f(vec3f(sqrt(c)), 1);
}`;

const lineOf = (looks: number) => `${sceneOf(looks)}
${SKIN}
@vertex fn vertex(v: Vertex) -> @builtin(position) vec4f {
  let x = rowOf(v, 0);
  let y = rowOf(v, 1);
  let z = rowOf(v, 2);
  let at = vec4f(v.position, 1);
  let n = v.normal.xyz;
  let line = list[v.thing].z;
  let out = normalize(vec3f(dot(x.xyz, n), dot(y.xyz, n), dot(z.xyz, n)));
  let world = vec3f(dot(x, at), dot(y, at), dot(z, at)) + out * line;
  return scene.view * vec4f(world + normalize(world - scene.eye) * line * ${LINE_BEHIND}, 1);
}
@fragment fn fragment() -> @location(0) vec4f {
  return vec4f(${LINE_COLOR.join(", ")}, 1);
}`;

const SHADOW_CODE = `
@group(0) @binding(0) var<uniform> sun: mat4x4f;
${SKIN}
@vertex fn vertex(v: Vertex) -> @builtin(position) vec4f {
  let at = vec4f(v.position, 1);
  return sun * vec4f(dot(rowOf(v, 0), at), dot(rowOf(v, 1), at), dot(rowOf(v, 2), at), 1);
}`;

// Each instance is one of the three patches that darkUnder gives.
const darkOf = (looks: number) => `${sceneOf(looks)}
@group(0) @binding(1) var<storage, read> list: array<vec4f>;
struct Seen {
  @builtin(position) place: vec4f,
  @location(0) at: vec2f,
  @location(1) dark: f32,
}
@vertex fn vertex(@builtin(instance_index) patch_at: u32, @builtin(vertex_index) corner: u32) -> Seen {
  let one = list[patch_at];
  var seen: Seen;
  seen.at = vec2f(f32(corner & 1), f32(corner >> 1)) * 2.0 - 1.0;
  seen.dark = one.w;
  let at = one.xy + seen.at * one.z;
  seen.place = scene.view * vec4f(at.x, 0.006, at.y, 1);
  return seen;
}
@fragment fn fragment(seen: Seen) -> @location(0) vec4f {
  let near = smoothstep(0.0, 0.75, 1.0 - dot(seen.at, seen.at));
  return vec4f(sqrt(mix(vec3f(1), ${CORNER}, near * seen.dark)), 1);
}`;

// One level of a picture from the level before it.
const SMALLER = `
@group(0) @binding(0) var smooth1: sampler;
@group(0) @binding(1) var before: texture_2d<f32>;
struct Seen { @builtin(position) place: vec4f, @location(0) uv: vec2f }
@vertex fn vertex(@builtin(vertex_index) corner: u32) -> Seen {
  let at = vec2f(f32(corner & 1), f32(corner >> 1)) * 2.0;
  return Seen(vec4f(at.x * 2.0 - 1.0, 1.0 - at.y * 2.0, 0, 1), at);
}
@fragment fn fragment(seen: Seen) -> @location(0) vec4f {
  return textureSample(before, smooth1, seen.uv);
}`;

type Column = Mat4[number];
const columns = (of: (column: Column) => Column, [x, y, z, move]: Mat4): Mat4 => [
  of(x),
  of(y),
  of(z),
  of(move),
];
// WebGL's depth goes from -1 to 1, and WebGPU's from 0.
export const toClip = (view: Mat4): Mat4 => columns(([x, y, z, w]) => [x, y, (z + w) / 2, w], view);
// From the world to a place in a shadow picture, which starts at its top.
export const toShadow = (view: Mat4): Mat4 =>
  columns(([x, y, z, w]) => [(x + w) / 2, (w - y) / 2, (z + w) / 2, w], view);

// A list that keeps its memory from frame to frame.
export function createList() {
  let numbers = new Float32Array(4096);
  let end = 0;
  return {
    clear() {
      end = 0;
    },
    // Returns where they start, in steps of four numbers.
    add(values: ArrayLike<number>) {
      if (end + values.length > numbers.length) {
        const larger = new Float32Array((end + values.length) * 2);
        larger.set(numbers);
        numbers = larger;
      }
      numbers.set(values, end);
      const at = end / 4;
      end += values.length;
      return at;
    },
    filled: () => numbers.subarray(0, end),
  };
}

const drawAll = (pass: GPURenderPassEncoder, things: ReadonlyArray<Placed>) => {
  for (const { part, at } of things) {
    pass.drawIndexed(part.count, 1, part.first, 0, at);
  }
};

// Returns undefined when there is no WebGPU here, and the canvas is still free then.
export async function createLook3Gpu(
  canvas: HTMLCanvasElement,
  model: Look3Model,
  pictures: ReadonlyArray<ImageBitmap>,
  site: Site,
  { onLost, onError }: Events,
): Promise<
  (Pick<Look3Renderer, "resize" | "draw" | "dispose"> & { readonly about: string }) | undefined
> {
  // Missing in an older browser, and on a page without HTTPS that is not localhost.
  const gpu = (navigator as Partial<Navigator>).gpu;
  const adapter = await gpu?.requestAdapter({ powerPreference: "high-performance" });
  if (!gpu || !adapter) {
    return undefined;
  }
  const f16 = adapter.features.has("shader-f16");
  const device = await adapter.requestDevice({ requiredFeatures: f16 ? ["shader-f16"] : [] });
  const context = canvas.getContext("webgpu");
  if (!context) {
    device.destroy();
    return undefined;
  }
  device.addEventListener("uncapturederror", ({ error }) => onError(error.message));
  void device.lost.then(({ reason, message }) => {
    // "destroyed" is our own dispose.
    if (reason !== "destroyed") {
      onLost(message);
    }
  });
  const format = gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: "opaque" });
  const { queue } = device;

  const { parts, sun, looks } = model;
  const partOf = (name: string) => present(parts.get(name), name);
  const standing = STILL.filter((name) => parts.has(name));
  const nowhere = Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0);
  const hemOf = createHems(model);

  const { VERTEX, FRAGMENT } = GPUShaderStage;
  const sceneLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: VERTEX | FRAGMENT, buffer: { type: "uniform" } },
      { binding: 1, visibility: VERTEX, buffer: { type: "read-only-storage" } },
    ],
  });
  const pictureLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: FRAGMENT, sampler: { type: "filtering" } },
      { binding: 1, visibility: FRAGMENT, texture: { viewDimension: "2d-array" } },
      { binding: 2, visibility: FRAGMENT, sampler: { type: "comparison" } },
      { binding: 3, visibility: FRAGMENT, texture: { sampleType: "depth" } },
      { binding: 4, visibility: FRAGMENT, texture: { sampleType: "depth" } },
    ],
  });
  const layout = device.createPipelineLayout({ bindGroupLayouts: [sceneLayout] });
  const buffers: Array<GPUVertexBufferLayout> = [
    {
      arrayStride: STRIDE,
      attributes: [
        { shaderLocation: 0, offset: OFFSETS.position, format: "float32x3" },
        // The fourth byte is empty. There is no format of three.
        { shaderLocation: 1, offset: OFFSETS.normal, format: "snorm8x4" },
        { shaderLocation: 2, offset: OFFSETS.color, format: "unorm8x4" },
        { shaderLocation: 3, offset: OFFSETS.kind, format: "uint8x2" },
        { shaderLocation: 4, offset: OFFSETS.uv, format: "sint16x2" },
        { shaderLocation: 5, offset: OFFSETS.bones, format: "uint8x4" },
        { shaderLocation: 6, offset: OFFSETS.weights, format: "unorm8x4" },
      ],
    },
  ];
  const module = (code: string) => device.createShaderModule({ code });
  const mainCode = module(mainOf(site, looks.length, f16));
  const lineCode = module(lineOf(looks.length));
  const shadowCode = module(SHADOW_CODE);
  const darkCode = module(darkOf(looks.length));
  const smallerCode = module(SMALLER);
  const depthStencil: GPUDepthStencilState = {
    format: DEPTH,
    depthWriteEnabled: true,
    depthCompare: "less",
  };
  const multisample = { count: SAMPLES };
  // These reject when a shader is wrong.
  const [main, line, shadow, dark, smaller] = await Promise.all([
    device.createRenderPipelineAsync({
      layout: device.createPipelineLayout({ bindGroupLayouts: [sceneLayout, pictureLayout] }),
      vertex: { module: mainCode, buffers },
      fragment: { module: mainCode, targets: [{ format }] },
      depthStencil,
      multisample,
    }),
    device.createRenderPipelineAsync({
      layout,
      vertex: { module: lineCode, buffers },
      fragment: { module: lineCode, targets: [{ format }] },
      primitive: { cullMode: "front" },
      depthStencil,
      multisample,
    }),
    device.createRenderPipelineAsync({
      layout,
      vertex: { module: shadowCode, buffers },
      depthStencil: { ...depthStencil, format: SHADOW, depthBias: 4, depthBiasSlopeScale: 2.5 },
    }),
    device.createRenderPipelineAsync({
      layout,
      vertex: { module: darkCode },
      fragment: {
        module: darkCode,
        targets: [
          {
            format,
            blend: {
              color: { srcFactor: "dst", dstFactor: "zero" },
              alpha: { srcFactor: "zero", dstFactor: "one" },
            },
          },
        ],
      },
      primitive: { topology: "triangle-strip" },
      depthStencil: { ...depthStencil, depthWriteEnabled: false },
      multisample,
    }),
    device.createRenderPipelineAsync({
      layout: "auto",
      vertex: { module: smallerCode },
      fragment: { module: smallerCode, targets: [{ format: "rgba8unorm" }] },
    }),
  ]);

  const { COPY_DST, UNIFORM, STORAGE, INDEX, VERTEX: VERTICES } = GPUBufferUsage;
  const bufferOf = (
    data: ArrayBuffer | Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>,
    usage: number,
  ) => {
    const buffer = device.createBuffer({ size: data.byteLength, usage: usage | COPY_DST });
    queue.writeBuffer(buffer, 0, data);
    return buffer;
  };
  const vertices = bufferOf(model.vertices, VERTICES);
  const indices = bufferOf(model.indices, INDEX);

  const linear = { magFilter: "linear", minFilter: "linear", mipmapFilter: "linear" } as const;
  const plain = device.createSampler(linear);
  const picturesOf = (images: ReadonlyArray<ImageBitmap>) => {
    const { width, height } = present(images[0], "a picture");
    const { TEXTURE_BINDING, COPY_DST: FILLED, RENDER_ATTACHMENT } = GPUTextureUsage;
    const texture = device.createTexture({
      size: [width, height, images.length],
      format: "rgba8unorm",
      mipLevelCount: Math.floor(Math.log2(Math.max(width, height))) + 1,
      usage: TEXTURE_BINDING | FILLED | RENDER_ATTACHMENT,
    });
    const encoder = device.createCommandEncoder();
    for (const [layer, source] of images.entries()) {
      queue.copyExternalImageToTexture(
        { source },
        { texture, origin: [0, 0, layer], premultipliedAlpha: true },
        [width, height],
      );
      const level = (baseMipLevel: number) =>
        texture.createView({
          dimension: "2d",
          baseMipLevel,
          mipLevelCount: 1,
          baseArrayLayer: layer,
          arrayLayerCount: 1,
        });
      for (let to = 1; to < texture.mipLevelCount; to++) {
        const pass = encoder.beginRenderPass({
          colorAttachments: [{ view: level(to), loadOp: "clear", storeOp: "store" }],
        });
        pass.setPipeline(smaller);
        pass.setBindGroup(
          0,
          device.createBindGroup({
            layout: smaller.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: plain },
              { binding: 1, resource: level(to - 1) },
            ],
          }),
        );
        pass.draw(3);
        pass.end();
      }
    }
    queue.submit([encoder.finish()]);
    return texture.createView({ dimension: "2d-array" });
  };

  const shadowOf = (size: number) =>
    device
      .createTexture({
        size: [size, size],
        format: SHADOW,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
      .createView();
  const still = shadowOf(STILL_SIZE);
  const moving = shadowOf(MOVING_SIZE);
  const nearer = device.createSampler({
    magFilter: "linear",
    minFilter: "linear",
    compare: "less-equal",
  });
  const lookAt = (images: ReadonlyArray<ImageBitmap>, wrap: GPUAddressMode) =>
    device.createBindGroup({
      layout: pictureLayout,
      entries: [
        {
          binding: 0,
          resource: device.createSampler({
            ...linear,
            addressModeU: wrap,
            addressModeV: wrap,
            maxAnisotropy: 4,
          }),
        },
        { binding: 1, resource: picturesOf(images) },
        { binding: 2, resource: nearer },
        { binding: 3, resource: still },
        { binding: 4, resource: moving },
      ],
    });
  const ground = lookAt(pictures.slice(0, 1), "clamp-to-edge");
  const layers = lookAt(pictures.slice(1), "repeat");

  const views = { still: sunView(sun, site.still), moving: sunView(sun, site.moving) };
  const scene = new Float32Array(LOOKS_AT + looks.length * 8);
  scene.set(toShadow(views.still).flat(), AT.stillSun);
  scene.set(toShadow(views.moving).flat(), AT.movingSun);
  scene.set(sun, AT.toSun);
  scene[AT.faces] = model.faces;
  scene.set(
    looks.flatMap((look) => [...look, 0]),
    LOOKS_AT,
  );
  const sceneBuffer = bufferOf(scene, UNIFORM);
  const movingSun = bufferOf(Float32Array.from(toClip(views.moving).flat()), UNIFORM);

  const groupOf = (uniform: GPUBuffer, storage: GPUBuffer) =>
    device.createBindGroup({
      layout: sceneLayout,
      entries: [
        { binding: 0, resource: { buffer: uniform } },
        { binding: 1, resource: { buffer: storage } },
      ],
    });

  const list = createList();
  const place = ({ part, rows, mood = "calm" }: Drawn3): Placed => {
    const [x, y] = MOODS[mood];
    const at = list.add([x, y, part.line, 0]);
    list.add(rows);
    return { part, at };
  };
  const drawShadow = (
    encoder: GPUCommandEncoder,
    view: GPUTextureView,
    group: GPUBindGroup,
    things: ReadonlyArray<Placed>,
  ) => {
    const pass = encoder.beginRenderPass({
      colorAttachments: [],
      depthStencilAttachment: {
        view,
        depthClearValue: 1,
        depthLoadOp: "clear",
        depthStoreOp: "store",
      },
    });
    pass.setPipeline(shadow);
    pass.setBindGroup(0, group);
    pass.setVertexBuffer(0, vertices);
    pass.setIndexBuffer(indices, "uint32");
    drawAll(pass, things);
    pass.end();
  };

  // The shadows of what never moves, once.
  const oyen = model.places.get("Oyen");
  const seat = oyen && compose(oyen.position, oyen.rotation, [oyen.scale, oyen.scale, oyen.scale]);
  const casters = [...standing, "Casters", "Oyen"].map((name) =>
    place({ part: partOf(name), rows: name === "Oyen" && seat ? rowsOf(seat) : nowhere }),
  );
  const once = device.createCommandEncoder();
  const stillSun = bufferOf(Float32Array.from(toClip(views.still).flat()), UNIFORM);
  drawShadow(once, still, groupOf(stillSun, bufferOf(list.filled(), STORAGE)), casters);
  queue.submit([once.finish()]);

  // Made again when the things need more room.
  const room = (size: number) => {
    const storage = device.createBuffer({ size, usage: STORAGE | COPY_DST });
    return { storage, seen: groupOf(sceneBuffer, storage), sunny: groupOf(movingSun, storage) };
  };
  let things4 = room(65_536);

  // Made again when the canvas has another size.
  const surfaceOf = ({ width, height }: HTMLCanvasElement) => {
    const of = (kind: GPUTextureFormat) =>
      device.createTexture({
        size: [width, height],
        format: kind,
        sampleCount: SAMPLES,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
    const [color, depth] = [of(format), of(DEPTH)];
    return {
      width,
      height,
      color,
      depth,
      views: [color.createView(), depth.createView()] as const,
    };
  };
  let surface: ReturnType<typeof surfaceOf> | undefined;

  const { vendor, architecture } = adapter.info;
  return {
    about: `WebGPU, ${f16 ? "f16" : "f32"}, ${vendor} ${architecture}`,

    resize(scale = 1) {
      fitCanvas(canvas, pixelsPerPoint(devicePixelRatio) * scale);
    },

    draw(camera, things, dusk = 0) {
      list.clear();
      const placed = things.map(place);
      const world = standing.map((name) => ({
        name,
        ...place({ part: partOf(name), rows: nowhere }),
      }));
      const floor = place({ part: partOf("Ground"), rows: nowhere });
      const patches = things
        // Only a body has more than one bone.
        .filter(({ rows }) => rows.length > ROWS)
        .map(({ part, rows }) => list.add(darkUnder(model, rows, hemOf(part))));
      const filled = list.filled();
      if (filled.byteLength > things4.storage.size) {
        things4.storage.destroy();
        things4 = room(filled.byteLength * 2);
      }
      queue.writeBuffer(things4.storage, 0, filled);

      const [x, y, z] = apply(compose(NO_MOVE, camera.rotation, NO_SCALE), [...SHINE, 0]);
      scene.set(toClip(viewProjection(camera, canvas)).flat(), AT.view);
      scene.set(camera.position, AT.eye);
      scene[AT.dusk] = dusk;
      scene.set([x, y, z], SHINE_AT);
      queue.writeBuffer(sceneBuffer, 0, scene);

      const encoder = device.createCommandEncoder();
      drawShadow(
        ...([encoder, moving, things4.sunny] as const),
        placed.filter((_, i) => things[i]?.moves),
      );

      if (surface?.width !== canvas.width || surface.height !== canvas.height) {
        surface?.color.destroy();
        surface?.depth.destroy();
        surface = surfaceOf(canvas);
      }
      const [red, green, blue] = mixVec3(SKY, EVENING_SKY, dusk);
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: surface.views[0],
            resolveTarget: context.getCurrentTexture().createView(),
            clearValue: [red, green, blue, 1],
            loadOp: "clear",
            // Only the picture made from the four samples is kept.
            storeOp: "discard",
          },
        ],
        depthStencilAttachment: {
          view: surface.views[1],
          depthClearValue: 1,
          depthLoadOp: "clear",
          depthStoreOp: "discard",
        },
      });
      pass.setVertexBuffer(0, vertices);
      pass.setIndexBuffer(indices, "uint32");
      pass.setBindGroup(0, things4.seen);
      pass.setPipeline(main);
      pass.setBindGroup(1, layers);
      // What stands in front first, so that less is drawn twice.
      drawAll(pass, placed);
      drawAll(pass, world);
      pass.setBindGroup(1, ground);
      drawAll(pass, [floor]);
      pass.setPipeline(dark);
      for (const at of patches) {
        pass.draw(4, 3, 0, at);
      }
      pass.setPipeline(line);
      const lined = [...placed, ...world.filter(({ name }) => name !== "World")];
      drawAll(
        pass,
        lined.filter(({ part }) => part.line > 0),
      );
      pass.end();
      queue.submit([encoder.finish()]);
    },

    dispose() {
      context.unconfigure();
      device.destroy();
    },
  };
}
