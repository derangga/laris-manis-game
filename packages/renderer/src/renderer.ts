import type { Region } from "./atlas";
import { FLOATS, regionOf, writeInstances } from "./instances";
import { paintAtlas } from "./paint";
import { present } from "./present";
import type { Sprite, Tile } from "./sprite";

export interface Renderer {
  // Matches the canvas to its layout size, and sets how many design units it shows.
  resize(viewWidth: number, viewHeight: number): void;
  // Draws in list order. Each run of sprites from one atlas is one draw call.
  draw(sprites: ReadonlyArray<Sprite>): void;
  dispose(): void;
}

const VERTEX = `#version 300 es
uniform vec2 view;
layout(location = 0) in vec2 corner;
layout(location = 1) in vec4 place;
layout(location = 2) in float rotation;
layout(location = 3) in vec4 rect;
layout(location = 4) in vec4 uv;
layout(location = 5) in vec4 tint;
out vec2 vUv;
out vec4 vTint;
void main() {
  vec2 point = (corner * rect.xy - rect.zw) * place.zw;
  float c = cos(rotation);
  float s = sin(rotation);
  point = mat2(c, s, -s, c) * point + place.xy;
  gl_Position = vec4(point / view * vec2(2, -2) + vec2(-1, 1), 0, 1);
  vUv = mix(uv.xy, uv.zw, corner);
  vTint = vec4(tint.rgb * tint.a, tint.a);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
uniform sampler2D atlas;
// highp: 16-bit UVs are about a texel off across a wide atlas on phone GPUs.
in highp vec2 vUv;
in vec4 vTint;
out vec4 color;
void main() {
  color = texture(atlas, vUv) * vTint;
}`;

// Location, size and offset of each per-sprite attribute, matching writeInstances.
const ATTRIBUTES = [
  [1, 4, 0],
  [2, 1, 4],
  [3, 4, 5],
  [4, 4, 9],
  [5, 4, 13],
] as const;

// Returns undefined when the browser has no WebGL2.
export function createRenderer(
  canvas: HTMLCanvasElement,
  atlases: ReadonlyArray<ReadonlyArray<Tile>>,
): Renderer | undefined {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) {
    return undefined;
  }

  // shortcut: painted once at the device pixel ratio, so a view scaled up (tablet) is soft; repaint at ratio x scale when tablets ship.
  const sheets = atlases.map((tiles, atlas) => paintAtlas(atlas, tiles, devicePixelRatio));
  const regions = new Map<Tile, Region>(sheets.flatMap((sheet) => [...sheet.regions]));
  const maxTexture = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) ?? Infinity);
  if (sheets.some(({ canvas }) => canvas.width > maxTexture || canvas.height > maxTexture)) {
    throw new Error(`An atlas is larger than this GPU's ${maxTexture}px textures`);
  }

  let data = new Float32Array(128 * FLOATS);
  let viewWidth = 1;
  let viewHeight = 1;

  const compile = (type: number, source: string) => {
    const shader = present(gl.createShader(type), "sprite shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };

  const build = () => {
    const program = gl.createProgram();
    const shaders = [compile(gl.VERTEX_SHADER, VERTEX), compile(gl.FRAGMENT_SHADER, FRAGMENT)];
    for (const shader of shaders) {
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const logs = [
        gl.getProgramInfoLog(program),
        ...shaders.map((shader) => gl.getShaderInfoLog(shader)),
      ];
      throw new Error(`Sprite shader failed: ${logs.join("\n")}`);
    }
    for (const shader of shaders) {
      gl.deleteShader(shader);
    }
    gl.useProgram(program);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const instances = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (const [location] of ATTRIBUTES) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribDivisor(location, 1);
    }

    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const textures = sheets.map((sheet) => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet.canvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    });

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return {
      program,
      vao,
      quad,
      instances,
      textures,
      view: gl.getUniformLocation(program, "view"),
    };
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

  return {
    resize(width, height) {
      viewWidth = width;
      viewHeight = height;
      // Setting a canvas size clears it, even to the same value.
      const backingWidth = Math.round(canvas.clientWidth * devicePixelRatio);
      const backingHeight = Math.round(canvas.clientHeight * devicePixelRatio);
      if (canvas.width !== backingWidth) {
        canvas.width = backingWidth;
      }
      if (canvas.height !== backingHeight) {
        canvas.height = backingHeight;
      }
    },

    draw(sprites) {
      if (!gpu) {
        return;
      }
      // The instance buffer is bound since build(), and nothing else binds another.
      if (sprites.length * FLOATS > data.length) {
        data = new Float32Array(sprites.length * 2 * FLOATS);
        gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
      }
      writeInstances(data, sprites, regions);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, sprites.length * FLOATS);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(gpu.view, viewWidth, viewHeight);

      let start = 0;
      let first = sprites[0];
      for (let end = 1; first; end++) {
        const { atlas } = regionOf(regions, first);
        const next = end < sprites.length ? sprites[end] : undefined;
        if (next && regionOf(regions, next).atlas === atlas) {
          continue;
        }
        // WebGL2 has no base instance, so the pointers move to the run's first sprite.
        for (const [location, size, offset] of ATTRIBUTES) {
          const at = (start * FLOATS + offset) * 4;
          gl.vertexAttribPointer(location, size, gl.FLOAT, false, FLOATS * 4, at);
        }
        gl.bindTexture(gl.TEXTURE_2D, present(gpu.textures[atlas], "atlas texture"));
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, end - start);
        start = end;
        first = next;
      }
    },

    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (!gpu) {
        return;
      }
      for (const texture of gpu.textures) {
        gl.deleteTexture(texture);
      }
      gl.deleteBuffer(gpu.quad);
      gl.deleteBuffer(gpu.instances);
      gl.deleteVertexArray(gpu.vao);
      gl.deleteProgram(gpu.program);
      gpu = undefined;
      // A browser allows few live contexts, and deleting the objects does not free this one.
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
