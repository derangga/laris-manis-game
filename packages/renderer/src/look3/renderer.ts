// Draws the village look: toon light, sun shadows, pictures, bodies with bones and thin outlines.
// The light is the node group `Toon` of design/3d/warung-look-3/materials.blend.
import { viewProjection } from "../3d/camera";
import type { Shot } from "../3d/camera";
import { apply, compose, mixVec3, NO_MOVE, NO_SCALE } from "../3d/math";
import type { Mat4, Vec3 } from "../3d/math";
import { present } from "../present";
import { OFFSETS, STRIDE, UV_STEPS } from "./model";
import type { Look3Model, Part } from "./model";
import { darkUnder, ROWS, rowsOf } from "./moves";

export type Mood = "calm" | "happy" | "sad" | "blink";
export type Drawn3 = {
  readonly part: Part;
  // From `bend` or `rowsOf`.
  readonly rows: Float32Array;
  readonly mood?: Mood;
  // Its shadow is drawn again in every frame.
  readonly moves?: boolean;
};

export interface Look3Renderer {
  // Matches the canvas to its layout size, on a page that shows it `scale` times larger.
  resize(scale?: number): void;
  // For a slow phone: one pixel for each point, no outlines and no moving shadows. Call resize and
  // draw after it, as a new size clears the canvas.
  light(on: boolean): void;
  // Gives up the extra pixels of `pixelsPerPoint`, for good. False if there were none. Then resize and
  // draw, as with light.
  dropPixels(): boolean;
  // `dusk` goes from 0, the day, to 1, the evening.
  draw(camera: Shot, things: ReadonlyArray<Drawn3>, dusk?: number): void;
  // A sharper ground than the model's, which may come at any time. One too large for the graphics of
  // the phone is not used.
  ground(picture: ImageBitmap): void;
  dispose(): void;
}

// shortcut: a phone with 3 pixels per point draws 2. Raise it if the edges look soft and the phone
// test allows it.
const MOST_PIXELS = 2;
// A monitor with 1 pixel per point gets 2 as well, and the browser makes the picture smaller. No phone
// has so few.
export const pixelsPerPoint = (ratio: number): number =>
  ratio < 1.5 ? MOST_PIXELS : Math.min(ratio, MOST_PIXELS);
// The still world: the shadows that never change, and what the camera never sees but that casts one.
export const STILL = ["World", "Counter"];
// What is different from place to place, in meters and with y up.
export type Site = {
  // The boxes that have shadows: all that stands still, and where people walk.
  readonly still: Box;
  readonly moving: Box;
  // The middles of the warm light in the evening: at the street lamp and in the shop.
  readonly lamp: Vec3;
  readonly shop: Vec3;
};
type Box = { readonly min: Vec3; readonly max: Vec3 };
export const STILL_SIZE = 2048;
export const MOVING_SIZE = 1024;
// How far the sun stands behind those boxes, so that a high palm still casts its shadow.
const SUN_DISTANCE = 14;
// Where the four faces of a person lie in their picture.
export const MOODS = { calm: [0, -0.5], happy: [0.5, -0.5], sad: [0, 0], blink: [0.5, 0] } as const;
// The painted highlight: up and to the left of whoever looks.
export const SHINE: Vec3 = [-0.451, 0.5512, 0.7015];
// How far a line stands behind its shape, in times its own width.
export const LINE_BEHIND = "5.0";
// The soft dark of a corner, which the still things have in their colors and people have under them.
// It reads the same in GLSL and in WGSL.
export const CORNER = "vec3(0.293, 0.197, 0.36)";
export const LINE_COLOR = [0.357, 0.188, 0.251];
export const SKY = [0.663, 0.875, 0.941] as const;
export const EVENING_SKY = [0.93, 0.55, 0.42] as const;

const SKIN = `
uniform vec4 rows[54];
layout(location = 0) in vec3 position;
layout(location = 1) in vec3 normal;
layout(location = 5) in uvec4 bones;
layout(location = 6) in vec4 weights;
vec4 rowOf(uint row) {
  return rows[bones.x * 3u + row] * weights.x + rows[bones.y * 3u + row] * weights.y
    + rows[bones.z * 3u + row] * weights.z + rows[bones.w * 3u + row] * weights.w;
}`;

// Comments stand outside the shaders, as everything inside is sent to the player.
// `above` is a little off the surface, or it would cast a shadow on itself. More where the sun only
// grazes it.
const vertexOf = (looks: number) => `#version 300 es
${SKIN}
uniform mat4 view;
uniform mat4 stillSun;
uniform mat4 movingSun;
uniform vec4 looks[${looks * 2}];
uniform vec2 mood;
uniform uint faces;
uniform mediump vec3 toSun;
layout(location = 2) in vec4 color;
layout(location = 3) in uvec2 kind;
layout(location = 4) in vec2 uv;
out highp vec3 vWorld;
out vec3 vNormal;
out vec4 vColor;
out highp vec3 vUv;
out highp vec3 vStill;
out highp vec3 vMoving;
out vec4 vShade;
out vec3 vEdge;
void main() {
  vec4 x = rowOf(0u);
  vec4 y = rowOf(1u);
  vec4 z = rowOf(2u);
  vec4 place = vec4(position, 1);
  vWorld = vec3(dot(x, place), dot(y, place), dot(z, place));
  vNormal = normalize(vec3(dot(x.xyz, normal), dot(y.xyz, normal), dot(z.xyz, normal)));
  gl_Position = view * vec4(vWorld, 1);
  vColor = color;
  vUv = vec3(uv / ${UV_STEPS}.0 + (kind.y >= faces ? mood : vec2(0)), float(kind.y));
  float graze = 1.0 - max(dot(vNormal, toSun), 0.0);
  vec4 above = vec4(vWorld + vNormal * (0.014 + 0.05 * graze * graze), 1);
  vStill = (stillSun * above).xyz;
  vMoving = (movingSun * above).xyz;
  vShade = looks[kind.x * 2u];
  vEdge = looks[kind.x * 2u + 1u].xyz;
}`;

// Colors are squared, which is close to linear light and costs no pow(). `sunAt` looks four times around
// the place, so that the edge of a shadow is soft and not a stair. After the light, in this order: the
// soft dark of a corner, the light edge, the highlight, and what is far away gets paler. In the evening
// everything is purple, but for the warm light in the shop and at the street lamp.
const fragmentOf = ({ lamp, shop }: Site) => `#version 300 es
precision mediump float;
precision mediump sampler2DArray;
precision highp sampler2DShadow;
uniform sampler2DArray pictures;
uniform sampler2DShadow stillShadow;
uniform sampler2DShadow movingShadow;
uniform highp vec3 eye;
uniform vec3 toSun;
uniform vec3 shine;
uniform float dusk;
in highp vec3 vWorld;
in vec3 vNormal;
in vec4 vColor;
in highp vec3 vUv;
in highp vec3 vStill;
in highp vec3 vMoving;
in vec4 vShade;
in vec3 vEdge;
out vec4 color;
float sunAt(sampler2DShadow map, highp vec3 place, highp float size) {
  highp vec2 off = abs(place.xy - 0.5);
  if (max(off.x, off.y) > 0.497) {
    return 1.0;
  }
  highp vec2 a = vec2(1.4, 0.5) / size;
  highp vec2 b = vec2(-a.y, a.x);
  return 0.25 * (texture(map, place + vec3(a, 0)) + texture(map, place - vec3(a, 0))
    + texture(map, place + vec3(b, 0)) + texture(map, place - vec3(b, 0)));
}
void main() {
  vec4 picture = texture(pictures, vUv);
  vec3 c = vColor.rgb * (1.0 - picture.a) + picture.rgb;
  c *= c;
  vec3 normal = normalize(vNormal);
  float light = 1.0186 * max(dot(normal, toSun), 0.0);
  light *= min(sunAt(stillShadow, vStill, ${STILL_SIZE}.0),
    sunAt(movingShadow, vMoving, ${MOVING_SIZE}.0));
  float lit = smoothstep(vShade.w, vEdge.x, light);
  c *= mix(vShade.rgb, vec3(1), lit);
  c *= mix(vec3(1), ${CORNER}, vColor.a);
  highp vec3 back = eye - vWorld;
  highp float far = length(back);
  float facing = 1.0 - sqrt(abs(dot(normal, back / far)));
  c = mix(c, vec3(1, 0.886, 0.659), smoothstep(0.35, 0.95, facing) * lit * vEdge.y);
  c = mix(c, vec3(1, 0.984, 0.916),
    smoothstep(0.955, 0.975, dot(normal, shine)) * vEdge.z * (lit * 0.7 + 0.3));
  c = mix(c, vec3(0.744, 0.857, 0.621), smoothstep(13.0, 30.0, far) * 0.55);
  highp vec3 lamp = vWorld - vec3(${lamp.join()});
  highp vec3 shop = (vWorld - vec3(${shop.join()})) * vec3(0.75, 1, 1);
  float glow = exp(-dot(lamp, lamp) * 0.5) + exp(-dot(shop, shop) * 0.9);
  c *= mix(vec3(1), vec3(0.36, 0.25, 0.5) + vec3(1.0, 0.62, 0.28) * glow, dusk);
  color = vec4(sqrt(c), 1);
}`;

// The same part a little larger, of which only the far side is drawn. It lies a little behind the shape,
// or every fold would get a line of its own.
const LINE_VERTEX = `#version 300 es
${SKIN}
uniform mat4 view;
uniform float line;
uniform vec3 eye;
void main() {
  vec4 x = rowOf(0u);
  vec4 y = rowOf(1u);
  vec4 z = rowOf(2u);
  vec4 place = vec4(position, 1);
  vec3 out3 = normalize(vec3(dot(x.xyz, normal), dot(y.xyz, normal), dot(z.xyz, normal)));
  vec3 at = vec3(dot(x, place), dot(y, place), dot(z, place)) + out3 * line;
  gl_Position = view * vec4(at + normalize(at - eye) * line * ${LINE_BEHIND}, 1);
}`;
const LINE_FRAGMENT = `#version 300 es
precision mediump float;
out vec4 color;
void main() { color = vec4(${LINE_COLOR.join(", ")}, 1); }`;
const SHADOW_FRAGMENT = `#version 300 es
precision mediump float;
void main() {}`;

// The soft dark on the floor under a person: three flat patches a little above it, for what darkUnder
// gives.
const DARK_VERTEX = `#version 300 es
uniform mat4 view;
uniform vec4 dark[3];
out vec2 vAt;
out float vDark;
void main() {
  vec4 one = dark[gl_InstanceID];
  vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vDark = one.w;
  vec2 at = one.xy + vAt * one.z;
  gl_Position = view * vec4(at.x, 0.006, at.y, 1);
}`;
// It is multiplied with the floor. The colors there are square roots already, so this is one too.
const DARK_FRAGMENT = `#version 300 es
precision mediump float;
in vec2 vAt;
in float vDark;
out vec4 color;
void main() {
  float near = smoothstep(0.0, 0.75, 1.0 - dot(vAt, vAt));
  color = vec4(sqrt(mix(vec3(1), ${CORNER}, near * vDark)), 1);
}`;

// From the world to a shadow picture that holds the box, with the sun straight above it.
export function sunView(sun: Vec3, box: Box): Mat4 {
  const side = Math.hypot(sun[2], sun[0]);
  const right: Vec3 = [sun[2] / side, 0, -sun[0] / side];
  const up: Vec3 = [
    sun[1] * right[2] - sun[2] * right[1],
    sun[2] * right[0] - sun[0] * right[2],
    sun[0] * right[1] - sun[1] * right[0],
  ];
  const corners = [box.min[0], box.max[0]].flatMap((x) =>
    [box.min[1], box.max[1]].flatMap((y) => [box.min[2], box.max[2]].map((z): Vec3 => [x, y, z])),
  );
  const range = (axis: Vec3) => {
    const at = corners.map((point) => point[0] * axis[0] + point[1] * axis[1] + point[2] * axis[2]);
    return { low: Math.min(...at), high: Math.max(...at) };
  };
  const [x, y, z] = [range(right), range(up), range(sun)];
  const wide = 2 / (x.high - x.low);
  const high = 2 / (y.high - y.low);
  const near = z.high + SUN_DISTANCE;
  const deep = -2 / (near - z.low);
  return [
    [right[0] * wide, up[0] * high, sun[0] * deep, 0],
    [right[1] * wide, up[1] * high, sun[1] * deep, 0],
    [right[2] * wide, up[2] * high, sun[2] * deep, 0],
    [
      (-(x.high + x.low) * wide) / 2,
      (-(y.high + y.low) * high) / 2,
      (-(near + z.low) * deep) / 2,
      1,
    ],
  ];
}

const half = ([x, y, z, w]: Mat4[number]): Mat4[number] => [
  (x + w) / 2,
  (y + w) / 2,
  (z + w) / 2,
  w,
];
// From -1..1, where WebGL draws, to 0..1, where it looks a pixel up.
const toPicture = ([x, y, z, move]: Mat4): Mat4 => [half(x), half(y), half(z), half(move)];

// How far a body reaches from its middle at the floor: its shoes, or its skirt.
export function createHems({ vertices, indices }: Pick<Look3Model, "vertices" | "indices">) {
  const points = new DataView(vertices);
  const hems = new Map<Part, number>();
  return (part: Part) => {
    let hem = hems.get(part);
    if (hem === undefined) {
      hem = 0;
      for (const index of indices.subarray(part.first, part.first + part.count)) {
        const at = index * STRIDE + OFFSETS.position;
        if (points.getFloat32(at + 4, true) < 0.1) {
          const [x, z] = [points.getFloat32(at, true), points.getFloat32(at + 8, true)];
          hem = Math.max(hem, Math.hypot(x, z));
        }
      }
      hems.set(part, hem);
    }
    return hem;
  };
}

// Matches the canvas to its layout size, with this many pixels for each point.
export function fitCanvas(canvas: HTMLCanvasElement, ratio: number) {
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  // Setting a canvas size clears it, even to the same value.
  if (canvas.width !== width) {
    canvas.width = width;
  }
  if (canvas.height !== height) {
    canvas.height = height;
  }
}

// Returns undefined when the browser has no WebGL2.
export function createLook3(
  canvas: HTMLCanvasElement,
  model: Look3Model,
  pictures: ReadonlyArray<ImageBitmap>,
  site: Site,
): Look3Renderer | undefined {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!gl) {
    return undefined;
  }
  const { parts, sun, looks } = model;
  const partOf = (name: string) => present(parts.get(name), name);
  // Not every place has a counter with goods on it.
  const standing = STILL.filter((name) => parts.has(name));
  const views = { still: sunView(sun, site.still), moving: sunView(sun, site.moving) };
  const nowhere = Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0);

  const programOf = (vertex: string, fragment: string) => {
    const program = gl.createProgram();
    const shaders = [
      [gl.VERTEX_SHADER, vertex] as const,
      [gl.FRAGMENT_SHADER, fragment] as const,
    ].map(([type, source]) => {
      const shader = present(gl.createShader(type), "shader");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const logs = [
        gl.getProgramInfoLog(program),
        ...shaders.map((one) => gl.getShaderInfoLog(one)),
      ];
      throw new Error(`Village shader failed: ${logs.join("\n")}`);
    }
    for (const shader of shaders) {
      gl.deleteShader(shader);
    }
    const names = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      const known = names.get(name);
      if (known !== undefined) {
        return known;
      }
      const found = gl.getUniformLocation(program, name);
      names.set(name, found);
      return found;
    };
    return { program, at };
  };

  const picturesOf = (images: ReadonlyArray<ImageBitmap>, repeat: boolean) => {
    const texture = gl.createTexture();
    const { width, height } = present(images[0], "a picture");
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    const levels = Math.floor(Math.log2(Math.max(width, height))) + 1;
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA8, width, height, images.length);
    for (const [layer, image] of images.entries()) {
      gl.texSubImage3D(
        ...([gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, width, height, 1] as const),
        ...([gl.RGBA, gl.UNSIGNED_BYTE, image] as const),
      );
    }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // The ground and the counter are seen from a low angle.
    const sharper = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharper) {
      gl.texParameterf(gl.TEXTURE_2D_ARRAY, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
    return texture;
  };

  const shadowOf = (size: number) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(
      ...([gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0] as const),
    );
    gl.drawBuffers([gl.NONE]);
    return { texture, frame, size };
  };

  // One list for every matrix of a view.
  const numbers = new Float32Array(16);
  const inOne = ([a, b, c, d]: Mat4) => {
    numbers.set(a);
    numbers.set(b, 4);
    numbers.set(c, 8);
    numbers.set(d, 12);
    return numbers;
  };
  const drawPart = ({ first, count }: Part) =>
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4);

  const hemOf = createHems(model);

  type Shadow = ReturnType<typeof shadowOf>;
  const drawShadow = (
    { program, at }: ReturnType<typeof programOf>,
    { frame, size }: Shadow,
    view: Mat4,
    things: ReadonlyArray<Pick<Drawn3, "part" | "rows">>,
  ) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, size, size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.uniformMatrix4fv(at("view"), false, inOne(view));
    gl.uniform1f(at("line"), 0);
    gl.uniform3f(at("eye"), 0, 99, 0);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2.5, 4);
    for (const { part, rows } of things) {
      gl.uniform4fv(at("rows"), rows);
      drawPart(part);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
  };

  // The latest sharp ground, kept for when the phone gives the graphics back.
  let sharp: ImageBitmap | undefined;
  const fits = ({ width, height }: ImageBitmap) =>
    Math.max(width, height) <= gl.getParameter(gl.MAX_TEXTURE_SIZE);

  const build = () => {
    const main = programOf(vertexOf(looks.length), fragmentOf(site));
    const line = programOf(LINE_VERTEX, LINE_FRAGMENT);
    const shadow = programOf(LINE_VERTEX, SHADOW_FRAGMENT);
    const dark = programOf(DARK_VERTEX, DARK_FRAGMENT);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, model.vertices, gl.STATIC_DRAW);
    const attribute = (at: number, size: number, type: number, one: boolean, offset: number) => {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, type, one, STRIDE, offset);
    };
    const whole = (at: number, size: number, offset: number) => {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribIPointer(at, size, gl.UNSIGNED_BYTE, STRIDE, offset);
    };
    attribute(0, 3, gl.FLOAT, false, OFFSETS.position);
    attribute(1, 3, gl.BYTE, true, OFFSETS.normal);
    attribute(2, 4, gl.UNSIGNED_BYTE, true, OFFSETS.color);
    whole(3, 2, OFFSETS.kind);
    attribute(4, 2, gl.SHORT, false, OFFSETS.uv);
    whole(5, 4, OFFSETS.bones);
    attribute(6, 4, gl.UNSIGNED_BYTE, true, OFFSETS.weights);
    const indices = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.indices, gl.STATIC_DRAW);

    const ground = picturesOf(sharp && fits(sharp) ? [sharp] : pictures.slice(0, 1), false);
    const layers = picturesOf(pictures.slice(1), true);
    const still = shadowOf(STILL_SIZE);
    const moving = shadowOf(MOVING_SIZE);

    gl.enable(gl.DEPTH_TEST);
    const { program, at } = main;
    gl.useProgram(program);
    gl.uniform1i(at("pictures"), 0);
    gl.uniform1i(at("stillShadow"), 1);
    gl.uniform1i(at("movingShadow"), 2);
    gl.uniform3fv(at("toSun"), sun);
    gl.uniform4fv(
      at("looks"),
      looks.flatMap((look) => [...look, 0]),
    );
    gl.uniform1ui(at("faces"), model.faces);
    gl.uniformMatrix4fv(at("stillSun"), false, inOne(toPicture(views.still)));
    gl.uniformMatrix4fv(at("movingSun"), false, inOne(toPicture(views.moving)));
    // The shadows of what never moves, once.
    const oyen = model.places.get("Oyen");
    const seat =
      oyen && compose(oyen.position, oyen.rotation, [oyen.scale, oyen.scale, oyen.scale]);
    drawShadow(
      ...([shadow, still, views.still] as const),
      [...standing, "Casters", "Oyen"].map((name) => ({
        part: partOf(name),
        rows: name === "Oyen" && seat ? rowsOf(seat) : nowhere,
      })),
    );
    return { main, line, shadow, dark, vao, vertices, indices, ground, layers, still, moving };
  };
  let gpu: ReturnType<typeof build> | undefined = build();
  const onLost = (event: Event) => {
    event.preventDefault();
    gpu = undefined;
  };
  const onRestored = () => {
    gpu = build();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  const bind = (unit: number, target: number, texture: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target, texture);
  };

  let lighter = false;
  let extra = true;
  const pixels = () => {
    if (lighter) {
      return 1;
    }
    return extra ? pixelsPerPoint(devicePixelRatio) : Math.min(devicePixelRatio, MOST_PIXELS);
  };

  return {
    light(on) {
      lighter = on;
    },

    dropPixels() {
      const before = pixels();
      extra = false;
      return pixels() < before;
    },

    ground(picture) {
      sharp = picture;
      // Without graphics for now, build() takes it when they are back.
      if (gpu && fits(picture)) {
        const before = gpu.ground;
        gpu.ground = picturesOf([picture], false);
        gl.deleteTexture(before);
      }
    },

    resize(scale = 1) {
      fitCanvas(canvas, pixels() * scale);
    },

    draw(camera, things, dusk = 0) {
      if (!gpu) {
        return;
      }
      const { main, line, shadow, dark, layers, ground, still, moving } = gpu;
      drawShadow(
        ...([shadow, moving, views.moving] as const),
        // Still cleared when light, or the last shadows would stay.
        lighter ? [] : things.filter(({ moves }) => moves),
      );

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const [red, green, blue] = mixVec3(SKY, EVENING_SKY, dusk);
      gl.clearColor(red, green, blue, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      bind(1, gl.TEXTURE_2D, still.texture);
      bind(2, gl.TEXTURE_2D, moving.texture);
      bind(0, gl.TEXTURE_2D_ARRAY, layers);
      const view = viewProjection(camera, canvas);
      const [x, y, z] = apply(compose(NO_MOVE, camera.rotation, NO_SCALE), [...SHINE, 0]);
      const { program, at } = main;
      gl.useProgram(program);
      gl.uniformMatrix4fv(at("view"), false, inOne(view));
      gl.uniform3fv(at("eye"), camera.position);
      gl.uniform3f(at("shine"), x, y, z);
      gl.uniform1f(at("dusk"), dusk);
      // What stands in front first, so that less is drawn twice.
      for (const { part, rows, mood = "calm" } of things) {
        gl.uniform4fv(at("rows"), rows);
        gl.uniform2fv(at("mood"), MOODS[mood]);
        drawPart(part);
      }
      gl.uniform4fv(at("rows"), nowhere);
      for (const name of standing) {
        drawPart(partOf(name));
      }
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, ground);
      drawPart(partOf("Ground"));

      gl.useProgram(dark.program);
      gl.uniformMatrix4fv(dark.at("view"), false, inOne(view));
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.DST_COLOR, gl.ZERO);
      gl.depthMask(false);
      for (const { part, rows } of things) {
        // Only a body has more than one bone.
        if (rows.length > ROWS) {
          gl.uniform4fv(dark.at("dark"), darkUnder(model, rows, hemOf(part)));
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 3);
        }
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      if (lighter) {
        return;
      }

      gl.useProgram(line.program);
      gl.uniformMatrix4fv(line.at("view"), false, inOne(view));
      gl.uniform3fv(line.at("eye"), camera.position);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      const lined = standing.filter((name) => name !== "World");
      for (const { part, rows } of [
        ...things,
        ...lined.map((name) => ({ part: partOf(name), rows: nowhere })),
      ]) {
        if (part.line > 0) {
          gl.uniform1f(line.at("line"), part.line);
          gl.uniform4fv(line.at("rows"), rows);
          drawPart(part);
        }
      }
      gl.disable(gl.CULL_FACE);
    },

    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      gpu = undefined;
      sharp = undefined;
      // This frees everything at once. A browser allows few live contexts.
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
