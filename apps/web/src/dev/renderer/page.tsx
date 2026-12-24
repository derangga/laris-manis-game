import { hit } from "@laris/renderer/hit";
import { createRenderer } from "@laris/renderer/renderer";
import { createToGame } from "@laris/renderer/to-game";
import { createSignal, Match, onSettled, Switch } from "solid-js";
import { play } from "../../sound/sound";
import { customerTiles } from "./customers";
import { createMeasure, DURATION_MS, reportText } from "./measure";
import { createScene, PANEL_WIDTH, sceneTiles, viewSize } from "./scene";

// The smallest thing a player taps, in CSS pixels (rules: Layout).
const SMALLEST = 48;
// Opening the audio can block for 100ms, and the effects are then built in idle time.
const SETTLE_MS = 1000;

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

// On the canvas's number panel, past its 5px edge.
const CSS = `
  .panel { position: absolute; top: 0; right: 0; bottom: 0; box-sizing: border-box;
    display: flex; flex-direction: column; justify-content: center; gap: 8px;
    padding: 12px 12px 12px 17px; color: #ffffff; font: 16px/1.35 system-ui, sans-serif;
    font-variant-numeric: tabular-nums; }
  .panel p { margin: 0; }
  /* Its own background: a lost context blanks the canvas that draws the panel. */
  .panel [role=alert] { padding: 8px; border-radius: 8px; background: #0e4b4f; }
  .panel strong { font-size: 40px; line-height: 1.1; }
  .panel textarea { flex: 1; min-height: 0; box-sizing: border-box; width: 100%; resize: none;
    padding: 8px; border: 0; border-radius: 8px; background: #fff4dc; color: #12363a;
    font: 16px/1.3 system-ui, sans-serif; }
  .panel .row { display: flex; gap: 8px; }
  .panel button { flex: 1 0 auto; min-height: 48px; padding: 0 8px; border: 0; border-radius: 12px;
    background: #ffd84a; color: #12363a; font: 700 16px system-ui, sans-serif;
    touch-action: manipulation; transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1); }
  .panel > button { flex: none; }
  .panel button:active { transform: scale(0.97); }
  .panel :focus-visible { outline: 3px solid #6fd0da; outline-offset: 2px; }
`;

const STOPPED = {
  hidden: "Stopped: the page was hidden, so the numbers would be wrong.",
  graphics:
    "Stopped: the phone dropped the graphics. Write this down in the issue, because it is a result too.",
};

type Panel =
  | { kind: "ready" }
  | { kind: "measuring"; secondsLeft: number }
  | { kind: "stopped"; reason: keyof typeof STOPPED }
  | { kind: "report"; text: string };

type Run = {
  // Frames before this time are not measured.
  from: number;
  measure: ReturnType<typeof createMeasure>;
  lock: Promise<WakeLockSentinel | undefined> | undefined;
  still: boolean;
  secondsLeft: number;
};

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export default function RendererPage() {
  let canvas!: HTMLCanvasElement;
  const sideways = new URLSearchParams(location.search).get("sideways") === "1";
  const [status, setStatus] = createSignal("");
  const [tapped, setTapped] = createSignal("");
  // Unset until the scene can be drawn.
  const [panel, setPanel] = createSignal<Panel | undefined>();
  const [panelWidth, setPanelWidth] = createSignal("0");
  const [copyLabel, setCopyLabel] = createSignal("Copy");
  let field!: HTMLTextAreaElement;
  // The frame loop reads this, not a signal: a signal read lags its write.
  let run: Run | undefined;
  // The renderer draws nothing while the context is lost, so those frames would count as fast.
  let contextLost = false;

  const secondsLeft = () => {
    const now = panel();
    return now?.kind === "measuring" ? now.secondsLeft : 0;
  };
  const report = () => {
    const now = panel();
    return now?.kind === "report" ? now.text : "";
  };

  const stopped = () => {
    const now = panel();
    return now?.kind === "stopped" ? STOPPED[now.reason] : "";
  };

  const endRun = () => {
    run?.lock?.then((lock) => lock?.release()).catch(() => {});
    run = undefined;
  };

  const stop = (reason: keyof typeof STOPPED) => {
    endRun();
    setPanel({ kind: "stopped", reason });
  };

  const start = () => {
    if (contextLost) {
      return stop("graphics");
    }
    play("tap");
    const seconds = DURATION_MS / 1000;
    run = {
      from: performance.now() + SETTLE_MS,
      measure: createMeasure(),
      // Missing over plain HTTP.
      lock: navigator.wakeLock?.request("screen").catch(() => undefined),
      still: false,
      secondsLeft: seconds,
    };
    setCopyLabel("Copy");
    setPanel({ kind: "measuring", secondsLeft: seconds });
  };

  const selectReport = () => field.setSelectionRange(0, field.value.length);

  // `navigator.clipboard` is missing over plain HTTP, where only the old command copies.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(field.value);
    } catch {
      field.focus();
      selectReport();
      if (!document.execCommand("copy")) {
        return setCopyLabel("Hold the text");
      }
    }
    setCopyLabel("Copied");
  };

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

    const onHidden = () => {
      if (run && document.hidden) {
        stop("hidden");
      }
    };
    document.addEventListener("visibilitychange", onHidden);
    const onContextLost = () => {
      contextLost = true;
      // The ready text would be white on a blank canvas.
      if (run || panel()?.kind === "ready") {
        stop("graphics");
      }
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    setPanel({ kind: "ready" });

    // From the start of navigation until the first frame was on screen.
    let loadTime = 0;
    let drawn = 0;
    const measureFrame = (current: Run, time: number) => {
      current.still ||= reducedMotion.matches;
      const elapsed = current.measure.add(time);
      if (elapsed < DURATION_MS) {
        const secondsLeft = Math.ceil((DURATION_MS - elapsed) / 1000);
        if (secondsLeft === current.secondsLeft) {
          return;
        }
        current.secondsLeft = secondsLeft;
        setPanel({ kind: "measuring", secondsLeft });
        return;
      }
      const text = reportText(current.measure.summary(), {
        loadTime,
        screen,
        pixelRatio: devicePixelRatio,
        sideways,
        dev: import.meta.env.DEV,
        still: current.still,
        userAgent: navigator.userAgent,
      });
      endRun();
      setPanel({ kind: "report", text });
    };

    let frames = 0;
    let since = performance.now();
    const frame = (time: number) => {
      request = requestAnimationFrame(frame);
      // The second callback: the first frame has been shown by then.
      if (++drawn === 2) {
        loadTime = performance.now();
      }
      renderer.draw(scene.frame(time, reducedMotion.matches));
      if (run && time >= run.from) {
        measureFrame(run, time);
      }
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
      endRun();
      document.removeEventListener("visibilitychange", onHidden);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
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
      <section class="panel" style={{ width: panelWidth() }}>
        <Switch>
          <Match when={panel()?.kind === "ready"}>
            <p>Turn off auto-lock and battery saver first. The test takes 2 minutes.</p>
            <button type="button" onClick={start}>
              Start test
            </button>
          </Match>
          <Match when={panel()?.kind === "measuring"}>
            <strong>{clock(secondsLeft())}</strong>
            <p>Measuring. Tap the items and keep this page open.</p>
          </Match>
          <Match when={panel()?.kind === "stopped"}>
            <p role="alert">{stopped()}</p>
            <button type="button" onClick={start}>
              Run again
            </button>
          </Match>
          <Match when={panel()?.kind === "report"}>
            <textarea
              ref={(element) => (field = element)}
              aria-label="Test report"
              readonly
              value={report()}
              onFocus={selectReport}
            />
            <div class="row">
              <button type="button" onClick={() => void copy()}>
                {copyLabel()}
              </button>
              <button type="button" onClick={start}>
                Run again
              </button>
            </div>
          </Match>
        </Switch>
      </section>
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
