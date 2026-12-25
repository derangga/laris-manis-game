import { present } from "../present";
import { FLOATS } from "./glb";
import type { Mesh, Model } from "./glb";
import type { Mat4 } from "./math";

// One mesh at one place. The same mesh may be drawn more than once in a frame.
export type Drawn = {
  readonly mesh: Mesh;
  readonly world: Mat4;
  // How much of a shadow is left, from 0 to 1. Absent: all of it.
  readonly fade?: number | undefined;
};

export interface Renderer3d {
  // Matches the canvas to its layout size.
  resize(): void;
  draw(view: Mat4, things: ReadonlyArray<Drawn>): void;
  dispose(): void;
}

// shortcut: a phone with 3 pixels per point draws 2, which is less than half the work. Raise it if
// the edges look soft and the frame rate allows it.
const MOST_PIXELS = 2;

const VERTEX = `#version 300 es
uniform mat4 view;
uniform mat4 world;
layout(location = 0) in vec3 position;
layout(location = 1) in vec3 normal;
layout(location = 2) in vec4 color;
out vec3 vNormal;
out vec4 vColor;
void main() {
  gl_Position = view * world * vec4(position, 1);
  vNormal = mat3(world) * normal;
  vColor = color;
}`;

// The light of design/3d/warung.blend: a sun from the upper left (its strength divided by pi), and
// the same soft light from everywhere. Colors are linear until the last step.
const FRAGMENT = `#version 300 es
precision highp float;
const vec3 TO_SUN = vec3(-0.4618, 0.6926, 0.5541);
const vec3 SUN = vec3(0.7321, 0.7102, 0.6735);
const vec3 SOFT = vec3(0.5208, 0.5432, 0.56);
uniform bool lit;
uniform float fade;
in vec3 vNormal;
in vec4 vColor;
out vec4 color;
void main() {
  vec3 light = lit ? SOFT + SUN * max(dot(normalize(vNormal), TO_SUN), 0.0) : vec3(1);
  vec3 linear = min(vColor.rgb * light, 1.0);
  vec3 screen = mix(linear * 12.92, 1.055 * pow(linear, vec3(1.0 / 2.4)) - 0.055,
    step(0.0031308, linear));
  float alpha = vColor.a * fade;
  color = vec4(screen * alpha, alpha);
}`;

// Location, size and offset of each part of a vertex, matching readGlb.
const ATTRIBUTES = [
  [0, 3, 0],
  [1, 3, 3],
  [2, 4, 6],
] as const;

// Returns undefined when the browser has no WebGL2.
export function createRenderer3d(canvas: HTMLCanvasElement, model: Model): Renderer3d | undefined {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
  if (!gl) {
    return undefined;
  }

  const compile = (type: number, source: string) => {
    const shader = present(gl.createShader(type), "shader");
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
      throw new Error(`3D shader failed: ${logs.join("\n")}`);
    }
    for (const shader of shaders) {
      gl.deleteShader(shader);
    }
    gl.useProgram(program);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, model.vertices, gl.STATIC_DRAW);
    for (const [location, size, offset] of ATTRIBUTES) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, FLOATS * 4, offset * 4);
    }
    const indices = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.indices, gl.STATIC_DRAW);

    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // The wood-shadow color: a tall screen can look under the counter.
    gl.clearColor(0.478, 0.271, 0.024, 1);
    return {
      program,
      vao,
      vertices,
      indices,
      view: gl.getUniformLocation(program, "view"),
      world: gl.getUniformLocation(program, "world"),
      lit: gl.getUniformLocation(program, "lit"),
      fade: gl.getUniformLocation(program, "fade"),
    };
  };

  let gpu: ReturnType<typeof build> | undefined = build();

  // One list for every matrix: flat() would make a new one for each thing in each frame.
  const numbers = new Float32Array(16);
  const inOne = ([a, b, c, d]: Mat4) => {
    numbers.set(a);
    numbers.set(b, 4);
    numbers.set(c, 8);
    numbers.set(d, 12);
    return numbers;
  };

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
    resize() {
      const ratio = Math.min(devicePixelRatio, MOST_PIXELS);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      // Setting a canvas size clears it, even to the same value.
      if (canvas.width !== width) {
        canvas.width = width;
      }
      if (canvas.height !== height) {
        canvas.height = height;
      }
    },

    draw(view, things) {
      if (!gpu) {
        return;
      }
      const { world, lit, fade } = gpu;
      gl.viewport(0, 0, canvas.width, canvas.height);
      // The depth is only cleared while it may be written.
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(gpu.view, false, inOne(view));

      // The shadows are see-through, so they come last.
      for (const kind of ["lit", "sky", "shadow"] as const) {
        const solid = kind !== "shadow";
        gl.uniform1i(lit, kind === "lit" ? 1 : 0);
        gl.depthMask(solid);
        if (kind === "lit") {
          gl.enable(gl.CULL_FACE);
        } else {
          gl.disable(gl.CULL_FACE);
        }
        if (solid) {
          gl.disable(gl.BLEND);
        } else {
          gl.enable(gl.BLEND);
        }
        for (const { mesh, world: place, fade: left = 1 } of things) {
          if (mesh.kind !== kind) {
            continue;
          }
          gl.uniform1f(fade, left);
          gl.uniformMatrix4fv(world, false, inOne(place));
          gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, mesh.first * 4);
        }
      }
    },

    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (!gpu) {
        return;
      }
      gl.deleteBuffer(gpu.vertices);
      gl.deleteBuffer(gpu.indices);
      gl.deleteVertexArray(gpu.vao);
      gl.deleteProgram(gpu.program);
      gpu = undefined;
      // A browser allows few live contexts, and deleting the objects does not free this one.
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
