import { createSignal } from "solid-js";
import { play } from "../sound/sound";
import type { createClock } from "./clock";
import type { watchGraphics } from "./graphics";
import type { createWakeLock } from "./wake-lock";

// How long lost graphics are waited for.
const GRAPHICS_MS = 5000;

// When the shift on the screen stands and goes on: the pause card, the countdown, a hidden page, a
// turned phone and lost graphics.
export function createPause(on: {
  readonly clock: Pick<ReturnType<typeof createClock>, "stop" | "go" | "stopped">;
  readonly wake: Pick<ReturnType<typeof createWakeLock>, "hold" | "release">;
  // The turn-phone screen covers the game.
  readonly blocked: () => boolean;
  readonly hidden: () => boolean;
  // What watchGraphics returned, undefined before it watches.
  readonly graphics: () => Pick<ReturnType<typeof watchGraphics>, "gone"> | undefined;
  // Lets the shift expire up to now.
  readonly expire: () => void;
  readonly over: () => boolean;
  // The profit report is on the screen.
  readonly reported: () => boolean;
  readonly ended: () => boolean;
  readonly end: () => void;
  // Brings the screen up to this moment.
  readonly refresh: () => void;
  readonly draw: () => void;
  readonly setDeadline: () => void;
  readonly animations: () => ReadonlyArray<Animation>;
  readonly focusPause: () => void;
  readonly closeCard: () => void;
  readonly noPicture: () => void;
}) {
  // The game clock stands whenever this is not "no", and the handlers ask the clock.
  // "waiting" stands without a dialog, until the page can be seen in landscape, with its graphics.
  type Halt = "no" | "paused" | "counting" | "waiting";
  const [halt, setHalt] = createSignal<Halt>("no");
  // The same, read by the handlers: a signal read lags its write.
  let halted: Halt = "no";
  const stand = (next: Halt) => {
    halted = next;
    setHalt(next);
  };
  let graphicsLimit: ReturnType<typeof setTimeout> | undefined;
  // Not watching yet counts as gone: handlers run only after open(), so none is watching only when
  // the canvas never drew.
  const lost = () => on.graphics()?.gone() !== false;

  // Only time on a visible page counts, as a browser often drops the graphics of a hidden one on
  // purpose. A pause card stays, and Lanjut starts the limit.
  const limitGraphics = () => {
    clearTimeout(graphicsLimit);
    if (on.graphics()?.gone() && halted !== "paused" && !on.hidden()) {
      graphicsLimit = setTimeout(() => {
        // A finished shift needs no picture for its result, but its report cannot go on without one.
        if (!on.over() || on.reported()) {
          on.noPicture();
        }
      }, GRAPHICS_MS);
    }
  };

  // The CSS transitions that a pause holds still.
  let held: Array<Animation> = [];
  // A shift that is over has only its goodbye left. A pause there would offer to throw away a
  // result that is already decided, so there is none. The report after it has one, to leave by.
  const pause = (to: "paused" | "waiting" = "paused") => {
    on.expire();
    if (on.over() && !on.reported()) {
      return;
    }
    on.clock.stop();
    on.wake.release();
    // Brings the screen up to this moment, so no later frame starts a transition. Also takes the
    // timer away.
    on.refresh();
    // Not with `transition: none` in CSS, which would jump to the end.
    for (const animation of on.animations()) {
      if ("transitionProperty" in animation && animation.playState === "running") {
        animation.pause();
        // pause() alone takes hold only at the next frame, a step further on.
        const { currentTime } = animation;
        animation.currentTime = currentTime;
        held.push(animation);
      }
    }
    // A shift that stands already keeps the way it stands.
    if (halted === "no" || halted === "counting") {
      stand(to);
    }
    // A card stops the limit.
    limitGraphics();
  };
  // The card, as the pause button and Back open it.
  const openPause = () => {
    // A wait for lost graphics has no way out of its own, so the card comes over it.
    if (halted === "waiting" && lost()) {
      stand("paused");
    }
    pause();
  };
  const onPauseButton = () => {
    play("tap");
    openPause();
  };
  // Back does not leave a shift.
  const onBack = () => {
    // The turn-phone screen covers everything.
    if (on.blocked()) {
      return;
    }
    if (halted === "paused") {
      // As Escape does: the card's `close` then goes on with the shift.
      on.closeCard();
    } else {
      openPause();
    }
  };
  const go = () => {
    // One more frame of the standing clock, or the light setting counts the pause as a slow frame.
    on.draw();
    on.clock.go();
    on.setDeadline();
    // One that was replaced or cancelled meanwhile is not paused, and must not start again.
    for (const animation of held) {
      if (animation.playState === "paused") {
        animation.play();
      }
    }
    held = [];
    stand("no");
  };
  const count = () => {
    // Lanjut reaches here a moment late, when the page may be gone or the phone turned.
    if (on.hidden() || on.blocked() || lost()) {
      stand("waiting");
      limitGraphics();
      return;
    }
    // The report has no time to get ready for.
    if (on.reported()) {
      return go();
    }
    stand("counting");
    on.wake.hold();
    on.focusPause();
  };
  const onVisibility = () => {
    limitGraphics();
    if (!on.hidden()) {
      if (halted === "waiting") {
        count();
      }
      // A shift that came up on a hidden page was refused its lock, and runs without a pause.
      else if (!on.ended() && !on.clock.stopped()) {
        on.wake.hold();
      }
      return;
    }
    pause();
    // A hidden page may be closed for good, so a finished shift gives its result now.
    if (on.over()) {
      on.end();
    }
  };
  const onTurn = () => {
    if (on.blocked()) {
      pause("waiting");
    } else if (halted === "waiting") {
      count();
    }
  };
  const onGraphics = () => {
    if (on.graphics()?.gone()) {
      pause("waiting");
      // pause() leaves a finished shift alone, and its report may still need the limit.
      limitGraphics();
      return;
    }
    clearTimeout(graphicsLimit);
    // The frame loop paints nothing while the clock stands.
    on.draw();
    if (halted === "waiting") {
      count();
    }
  };
  // For when the shift leaves the screen.
  const stop = () => clearTimeout(graphicsLimit);

  return {
    halt,
    onPauseButton,
    onBack,
    count,
    go,
    onVisibility,
    onTurn,
    onGraphics,
    stop,
  };
}
