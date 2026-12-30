import type { Element } from "solid-js";
import { createSignal, Match, Switch } from "solid-js";
import { createMeasure, DURATION_MS, reportText } from "./measure";

// Opening the audio can block for 100ms, and the effects are then built in idle time.
const SETTLE_MS = 1000;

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
  .panel .row { display: flex; flex-wrap: wrap; gap: 8px; }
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

// The 2-minute test of a page that draws, with a report to copy. The page calls `frame` after each
// frame it drew.
export function createPhoneTest({
  sideways,
  onStart,
  more,
}: {
  sideways: boolean;
  onStart?: () => void;
  // Lines for the end of the report, read when the test is over.
  more?: () => ReadonlyArray<string>;
}) {
  // Unset until the scene can be drawn.
  const [panel, setPanel] = createSignal<Panel | undefined>();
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
    onStart?.();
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

  const onHidden = () => {
    if (run && document.hidden) {
      stop("hidden");
    }
  };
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

  // From the start of navigation until the first frame was on screen.
  let loadTime = 0;
  let drawn = 0;
  const measureFrame = (current: Run, time: number, still: boolean) => {
    current.still ||= still;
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
      more: more?.(),
    });
    endRun();
    setPanel({ kind: "report", text });
  };

  const frame = (time: number, still: boolean) => {
    // The second callback: the first frame has been shown by then.
    if (++drawn === 2) {
      loadTime = performance.now();
    }
    if (run && time >= run.from) {
      measureFrame(run, time, still);
    }
  };

  // Call it when the page can draw. Returns what ends the test.
  const watch = (canvas: HTMLCanvasElement) => {
    document.addEventListener("visibilitychange", onHidden);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    setPanel({ kind: "ready" });
    return () => {
      endRun();
      document.removeEventListener("visibilitychange", onHidden);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
    };
  };

  const Panel = (props: { width: string; children?: Element }) => (
    <>
      <style>{CSS}</style>
      <section class="panel" style={{ width: props.width }}>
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
        {props.children}
      </section>
    </>
  );

  // `lost` is for a page without WebGL, whose canvas tells nothing.
  return { frame, watch, Panel, running: () => run !== undefined, lost: onContextLost };
}
