// The village look with everyone in it, and the 2-minute phone test.
// `?view=count` looks from close by, and `?frame=60` stands still at one frame of the film.
// `?gpu=webgpu` draws with WebGPU. To make the work heavier, `?pixels=4` draws that many pixels for each
// point, and `?copies=20` draws everything that is not the still world that many times.
import { mixCameras } from "@laris/renderer/3d/camera";
import { inOut } from "@laris/renderer/easing";
import { decodePictures, readLook3 } from "@laris/renderer/look3/model";
import { FRAMES_PER_SECOND } from "@laris/renderer/look3/moves";
import { createLook3, pixelsPerPoint } from "@laris/renderer/look3/renderer";
import type { Look3Renderer } from "@laris/renderer/look3/renderer";
import { createSignal, onSettled } from "solid-js";
import { layoutFor } from "../../shift/layout";
import { camerasOf } from "../../village/figures";
import { WARUNG } from "../../village/places";
import file from "../../world/village.glb?url";
import { createPhoneTest } from "../renderer/phone-test";
import { END, thingsAt } from "./film";

const model = readLook3(await (await fetch(file)).arrayBuffer());
const pictures = await decodePictures(model);
const cameras = camerasOf(model);

// How long the camera takes from one view to the other, in ms.
const MOVE_MS = 600;
// On the test's panel, which covers what the number panel of the game covers.
const CSS = `.panel { background: #0e4b4f; }`;

const UPRIGHT = { top: "0", left: "0", width: "100dvw", height: "100dvh" };
// A quarter turn clockwise about the top left corner, then moved back into the window.
const SIDEWAYS = {
  top: "0",
  left: "100dvw",
  width: "100dvh",
  height: "100dvw",
  "transform-origin": "0 0",
  transform: "rotate(90deg)",
};

type Renderer = Pick<Look3Renderer, "resize" | "draw" | "dispose">;

export default function VillagePage() {
  let main!: HTMLElement;
  let canvas!: HTMLCanvasElement;
  const query = new URLSearchParams(location.search);
  const sideways = query.get("sideways") === "1";
  const fixed = query.get("frame");
  const webgpu = query.get("gpu") === "webgpu";
  const pixels = Number(query.get("pixels")) || pixelsPerPoint(devicePixelRatio);
  const copies = Math.max(1, Math.floor(Number(query.get("copies"))) || 1);
  // The view the camera goes to, and when it left the other one. Read by the frame loop.
  let goal: "wide" | "count" = query.get("view") === "count" ? "count" : "wide";
  let left = -Infinity;
  const [view, setView] = createSignal(goal);
  const [status, setStatus] = createSignal("");
  const [panel, setPanel] = createSignal("30%");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let drawnWith = "WebGL2";
  // The time that `draw` took in JavaScript since the test started, in ms.
  let spent = 0;
  let draws = 0;
  const test = createPhoneTest({
    sideways,
    onStart: () => {
      spent = 0;
      draws = 0;
    },
    more: () => {
      // The browser may give a very large picture fewer pixels than it was asked for.
      const gl = webgpu ? null : canvas.getContext("webgl2");
      const [width, height] = gl
        ? [gl.drawingBufferWidth, gl.drawingBufferHeight]
        : [canvas.width, canvas.height];
      return [
        `Drawn with: ${drawnWith}`,
        `Picture: ${width} x ${height}, ${pixels} pixels per point`,
        `Copies: ${copies}`,
        `JavaScript of a frame: ${(spent / Math.max(1, draws)).toFixed(2)} ms`,
      ];
    },
  });
  const look = (next: "wide" | "count") => {
    goal = next;
    left = performance.now();
    setView(next);
  };

  // Stays in the place of the frames per second.
  let failed = "";
  const fail = (why: string) => {
    failed ||= why;
    setStatus(failed);
  };

  const open = async (): Promise<Renderer | undefined> => {
    if (!webgpu) {
      return createLook3(canvas, model, pictures, WARUNG.site);
    }
    const { createLook3Gpu } = await import("@laris/renderer/look3/webgpu");
    const made = await createLook3Gpu(canvas, model, pictures, WARUNG.site, {
      onLost: (why) => {
        fail(`The WebGPU device was lost. Reload the page. ${why}`);
        test.lost();
      },
      onError: fail,
    });
    drawnWith = made?.about ?? "";
    return made;
  };

  const run = (renderer: Renderer) => {
    const drawAt = (time: number) => {
      const t = reducedMotion.matches ? 1 : inOut(Math.min(1, (time - left) / MOVE_MS));
      const from = goal === "wide" ? cameras.count : cameras.wide;
      const frame = fixed === null ? ((time / 1000) * FRAMES_PER_SECOND) % END : Number(fixed);
      const things = thingsAt(model, frame);
      const all = Array.from({ length: copies }, () => things).flat();
      const camera = t < 1 ? mixCameras(from, cameras[goal], Math.max(0, t)) : cameras[goal];
      const start = performance.now();
      renderer.draw(camera, all);
      spent += performance.now() - start;
      draws++;
    };
    const resize = () => {
      const { scene, scale } = layoutFor(main.clientWidth, main.clientHeight, 3, 2);
      const width = scene * scale;
      canvas.style.width = `${width}px`;
      setPanel(`${main.clientWidth - width}px`);
      renderer.resize(pixels / pixelsPerPoint(devicePixelRatio));
      drawAt(performance.now());
    };
    const observer = new ResizeObserver(resize);
    observer.observe(main);
    const endTest = test.watch(canvas);
    let frames = 0;
    let since = performance.now();
    const frame = (time: number) => {
      request = requestAnimationFrame(frame);
      drawAt(time);
      test.frame(time, reducedMotion.matches);
      frames++;
      if (time - since >= 500) {
        setStatus(failed || `${Math.round((frames * 1000) / (time - since))} fps`);
        frames = 0;
        since = time;
      }
    };
    let request = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(request);
      endTest();
      observer.disconnect();
      renderer.dispose();
    };
  };

  onSettled(() => {
    let closed = false;
    let end: (() => void) | undefined;
    const start = async () => {
      try {
        const renderer = await open();
        if (closed) {
          renderer?.dispose();
        } else if (renderer) {
          end = run(renderer);
        } else {
          fail(
            `This browser has no ${webgpu ? "WebGPU" : "WebGL2"}, so the scene cannot be drawn.`,
          );
        }
      } catch (error) {
        fail(String(error));
      }
    };
    void start();
    return () => {
      closed = true;
      end?.();
    };
  });

  return (
    <main
      ref={(element) => (main = element)}
      style={{ position: "fixed", ...(sideways ? SIDEWAYS : UPRIGHT) }}
    >
      <canvas
        ref={(element) => (canvas = element)}
        style={{ display: "block", height: "100%", "touch-action": "none" }}
      />
      <test.Panel width={panel()}>
        <button type="button" onClick={() => look(view() === "wide" ? "count" : "wide")}>
          {view() === "wide" ? "Close view" : "Wide view"}
        </button>
      </test.Panel>
      <style>{CSS}</style>
      <output
        style={{
          position: "absolute",
          top: "8px",
          left: "8px",
          padding: "2px 6px",
          background: "#12363a",
          color: "#ffffff",
          font: "14px monospace",
          "font-variant-numeric": "tabular-nums",
          "pointer-events": "none",
        }}
      >
        {status()}
      </output>
    </main>
  );
}
