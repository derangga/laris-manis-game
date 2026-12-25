import { hit } from "@laris/renderer/hit";
import { createRenderer } from "@laris/renderer/renderer";
import { createToGame } from "@laris/renderer/to-game";
import { createSignal, onSettled } from "solid-js";
import { play } from "../../sound/sound";
import { customerTiles } from "./customers";
import { createPhoneTest } from "./phone-test";
import { createScene, PANEL_WIDTH, sceneTiles, viewSize } from "./scene";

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

export default function RendererPage() {
  let canvas!: HTMLCanvasElement;
  const sideways = new URLSearchParams(location.search).get("sideways") === "1";
  const [status, setStatus] = createSignal("");
  const [tapped, setTapped] = createSignal("");
  const [panelWidth, setPanelWidth] = createSignal("0");
  const test = createPhoneTest({ sideways, onStart: () => play("tap") });

  onSettled(() => {
    const renderer = createRenderer(canvas, [[...sceneTiles, ...customerTiles]]);
    if (!renderer) {
      setStatus("This browser has no WebGL2, so the scene cannot be drawn.");
      return;
    }

    const taps = new Map<number, number>();
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let scene: ReturnType<typeof createScene>;
    let toGame: ReturnType<typeof createToGame>;
    let smallest: number;
    const resize = () => {
      // The canvas fills the root, and a CSS turn does not change its layout size.
      const size = { width: canvas.clientWidth, height: canvas.clientHeight };
      const view = viewSize(size.width, size.height);
      renderer.resize(view.width, view.height);
      scene = createScene(view, taps);
      toGame = createToGame(size, sideways, view);
      smallest = (SMALLEST * view.width) / size.width;
      // Resizing cleared the canvas, and this runs after the frame callback, so draw before paint.
      renderer.draw(scene.frame(performance.now(), reducedMotion.matches));
      setPanelWidth(`${(PANEL_WIDTH / view.width) * 100}%`);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const onPointerDown = (event: PointerEvent) => {
      const point = toGame(event.clientX, event.clientY);
      const item = hit(scene.targets, point.x, point.y, smallest);
      if (item < 0) {
        return;
      }
      scene.tap(item, performance.now(), reducedMotion.matches);
      play("price");
      setTapped(`item ${item + 1}`);
    };
    canvas.addEventListener("pointerdown", onPointerDown);

    const endTest = test.watch(canvas);

    let frames = 0;
    let since = performance.now();
    const frame = (time: number) => {
      request = requestAnimationFrame(frame);
      renderer.draw(scene.frame(time, reducedMotion.matches));
      test.frame(time, reducedMotion.matches);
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
      endTest();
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
      <test.Panel width={panelWidth()} />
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
