import { inOut } from "@laris/renderer/easing";
import { present } from "@laris/renderer/present";
import { createTrack, moveTo, valueAt } from "@laris/renderer/timeline";
import { createToGame } from "@laris/renderer/to-game";
import { createSignal, For, onSettled } from "solid-js";
import { itemAt, mixCameras, viewProjection } from "./camera";
import { readGlb } from "./glb";
import { HOP_SECONDS, ITEMS, posesAt, worldsOf } from "./motion";
import { createRenderer3d } from "./renderer";
import file from "./warung.glb?url";

// The page draws at once, so the scene is loaded before it.
const response = await fetch(file);
if (!response.ok) {
  throw new Error(`The scene did not load: ${response.status}`);
}
const model = readGlb(await response.arrayBuffer());
const CAMERAS = [
  present(model.cameras.get("Camera_1_Customer"), "camera 1"),
  present(model.cameras.get("Camera_2_Items"), "camera 2"),
] as const;
const VIEWS = ["Customer", "Items"];
const MOVE_MS = 900;

// The smallest thing a player taps, in CSS pixels (rules: Layout).
const SMALLEST = 48;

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

// The buttons stand where the game has its number panel.
const CSS = `
  .views { position: absolute; right: 16px; bottom: 16px; display: flex; gap: 8px; }
  .views button { min-width: 88px; min-height: 48px; padding: 0 12px; border: 3px solid #12363a;
    border-radius: 14px; background: #ffffff; color: #12363a; font: 700 16px system-ui, sans-serif;
    touch-action: manipulation; }
  .views button[aria-pressed=true] { background: #f4c542; }
  .views :focus-visible { outline: 3px solid #12363a; outline-offset: 3px; }
`;

export default function Warung3dPage() {
  let canvas!: HTMLCanvasElement;
  const sideways = new URLSearchParams(location.search).get("sideways") === "1";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const [status, setStatus] = createSignal("");
  const [tapped, setTapped] = createSignal("");
  const [view, setView] = createSignal(0);
  // 0 is the first camera and 1 the second.
  const between = createTrack(0, inOut);

  const look = (next: number) => {
    setView(next);
    moveTo(between, next, performance.now(), reducedMotion.matches ? 0 : MOVE_MS);
  };

  onSettled(() => {
    const renderer = createRenderer3d(canvas, model);
    if (!renderer) {
      setStatus("This browser has no WebGL2, so the scene cannot be drawn.");
      return;
    }

    const start = performance.now();
    const hops = new Map<string, number>();
    const drawAt = (time: number) => {
      const size = { width: canvas.clientWidth, height: canvas.clientHeight };
      const camera = mixCameras(...CAMERAS, valueAt(between, time));
      const projection = viewProjection(camera, size);
      const poses = posesAt((time - start) / 1000, hops, reducedMotion.matches);
      const worlds = worldsOf(model.nodes, poses);
      renderer.draw(projection, worlds, poses);
      return { size, projection, worlds };
    };
    const resize = () => {
      renderer.resize();
      // Resizing cleared the canvas, and this runs after the frame callback, so draw before paint.
      last = drawAt(performance.now());
    };
    renderer.resize();
    // A tap is about the frame that the player saw.
    let last = drawAt(start);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const onPointerDown = (event: PointerEvent) => {
      const { size, projection, worlds } = last;
      const targets = model.nodes.flatMap(({ name, mesh }, index) =>
        mesh && ITEMS.includes(name)
          ? [{ name, world: present(worlds[index], name), min: mesh.min, max: mesh.max }]
          : [],
      );
      const point = createToGame(size, sideways, size)(event.clientX, event.clientY);
      const item = itemAt(targets, projection, size, point, SMALLEST);
      if (item === undefined) {
        return;
      }
      setTapped(item);
      const now = (performance.now() - start) / 1000;
      // A hop is short, so a second tap waits for the ground instead of making the item jump back.
      if (now - (hops.get(item) ?? -Infinity) >= HOP_SECONDS) {
        hops.set(item, now);
      }
    };
    canvas.addEventListener("pointerdown", onPointerDown);

    let frames = 0;
    let since = start;
    const frame = (time: number) => {
      request = requestAnimationFrame(frame);
      last = drawAt(time);
      frames++;
      if (time - since >= 500) {
        setStatus(`${Math.round((frames * 1000) / (time - since))} fps`);
        frames = 0;
        since = time;
      }
    };
    let request = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      renderer.dispose();
    };
  });

  return (
    <main style={{ position: "fixed", ...(sideways ? SIDEWAYS : UPRIGHT) }}>
      <canvas
        ref={(element) => (canvas = element)}
        style={{ display: "block", width: "100%", height: "100%", "touch-action": "none" }}
      />
      <style>{CSS}</style>
      <div class="views" role="group" aria-label="Camera">
        <For each={VIEWS}>
          {(name, index) => (
            <button
              type="button"
              aria-pressed={view() === index() ? "true" : "false"}
              onClick={() => look(index())}
            >
              {name}
            </button>
          )}
        </For>
      </div>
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
        {[status(), tapped()].filter(Boolean).join(" · ")}
      </output>
    </main>
  );
}
