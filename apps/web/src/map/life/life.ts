// The things that move on a map: hens, people, Oyen and what the wind sways, drawn from one sheet of
// cells over the still picture, which has each of them standing still.

import { present } from "../../present";
import "../../sound/chicken";
import { play } from "../../sound/sound";

// All pixels are of the large sheet and of the large map.
export type Life = {
  readonly width: number;
  // Where a cell is in the sheet, its size, and where it lies on the map.
  readonly cells: ReadonlyArray<ReadonlyArray<number>>;
  readonly movers: ReadonlyArray<Mover>;
};

type State = {
  // Absent: the still picture itself.
  readonly cell?: number;
  // How long, from and to, in ms.
  readonly rest: ReadonlyArray<number>;
  // Which clips may come, each with its weight.
  readonly next: ReadonlyArray<ReadonlyArray<string | number>>;
  readonly tap?: string;
  // How far from its first place the mover is, across and down.
  readonly at?: ReadonlyArray<number>;
};

type Clip = {
  readonly to: string;
  // Each picture fades into the next one.
  readonly blend?: boolean;
  // A cell, or -1 for the still picture, how long in ms, and how far from where the clip starts.
  readonly frames: ReadonlyArray<ReadonlyArray<number>>;
};

export type Mover = {
  // hen, chick, oyen, person or wind.
  readonly kind: string;
  readonly start: string;
  // The empty ground where the still one stands.
  readonly under?: number;
  // With `undefined`, so that the JSON is one of these as it is.
  readonly states: Readonly<Record<string, State | undefined>>;
  readonly clips: Readonly<Record<string, Clip | undefined>>;
};

// The large map.
const [WIDTH, HEIGHT] = [3376, 2960];
// Around an animal that still counts as a tap on it: 20 units of the 844 x 390 drawing, so a chick is
// about 48 px to tap on a 640 x 360 screen.
const REACH = 20 * 4;
// So near, the screen itself keeps the time: a timer comes too late for the next picture.
const SOON_MS = 50;
// How long one waits that may not start yet.
const WAIT_MS = 600;

const calm = ({ kind }: Mover) => kind === "person" || kind === "wind";
const stateOf = (data: Mover, name: string) => present(data.states[name], "a state");

// A cell and how far from its own place on the map it is drawn. With `into`, that cell shows through it
// by `mix`, from 0 to 1.
type Look = {
  readonly cell: number;
  readonly x: number;
  readonly y: number;
  readonly into: number;
  readonly mix: number;
};

/** What each mover does, and when. Times are in ms of one clock. */
export function createMovers(all: Life["movers"], now: number, random = Math.random) {
  const restOf = ({ rest: [from = 0, to = 0] }: State) => from + (to - from) * random();
  // So that not everything moves at once.
  const most = Math.max(2, Math.floor(all.filter(calm).length / 3));
  const movers = all.map((data) => ({
    data,
    state: data.start,
    look: { cell: -1, x: 0, y: 0, into: -1, mix: 0 } as Look,
    clip: undefined as Clip | undefined,
    frame: 0,
    // A tap that waits for its turn, and one that plays.
    tapped: false,
    tapping: false,
    // Each with its own part of its rest, so that they never start together.
    until: now + restOf(stateOf(data, data.start)) * random(),
  }));
  type Moving = (typeof movers)[number];

  const lookOf = (mover: Moving, at: number): Look => {
    const state = stateOf(mover.data, mover.state);
    const [x = 0, y = 0] = state.at ?? [];
    if (!mover.clip) {
      return { cell: state.cell ?? -1, x, y, into: -1, mix: 0 };
    }
    const { frames, blend, to } = mover.clip;
    const [cell = -1, ms = 1, dx = 0, dy = 0] = present(frames[mover.frame], "a frame");
    const [into] = frames[mover.frame + 1] ?? [stateOf(mover.data, to).cell];
    return {
      cell,
      x: x + dx,
      y: y + dy,
      into: into ?? -1,
      mix: blend ? Math.min(1, Math.max(0, 1 - (mover.until - at) / ms)) : 0,
    };
  };
  // Each picture ends by the clock and not by when the screen drew it, so that all last equally long.
  const show = (mover: Moving, at: number) => {
    const [, ms = 0] = present(mover.clip?.frames[mover.frame], "a frame");
    mover.until = at + ms;
  };
  const play = (mover: Moving, name: string, at: number) => {
    mover.clip = present(mover.data.clips[name], "a clip");
    mover.frame = 0;
    show(mover, at);
  };
  const rest = (mover: Moving, at: number) => {
    mover.until = at + restOf(stateOf(mover.data, mover.state));
  };
  const react = (mover: Moving, at: number) => {
    const { tap } = stateOf(mover.data, mover.state);
    mover.tapped = false;
    if (tap === undefined) {
      rest(mover, at);
      return;
    }
    mover.tapping = true;
    play(mover, tap, at);
  };
  const pick = (mover: Moving, at: number) => {
    const { next } = stateOf(mover.data, mover.state);
    let left = random() * next.reduce((sum, [, weight]) => sum + Number(weight), 0);
    const chosen = next.find(([, weight]) => (left -= Number(weight)) < 0) ?? next.at(-1);
    play(mover, String(chosen?.[0]), at);
  };
  const step = (mover: Moving, at: number) => {
    if (mover.clip) {
      mover.frame++;
      if (mover.frame < mover.clip.frames.length) {
        show(mover, at);
        return;
      }
      mover.state = mover.clip.to;
      mover.clip = undefined;
      mover.tapping = false;
      if (mover.tapped) {
        react(mover, at);
      } else {
        rest(mover, at);
      }
    } else if (mover.tapped) {
      react(mover, at);
    } else if (
      calm(mover.data) &&
      movers.filter((one) => one.clip && calm(one.data)).length >= most
    ) {
      mover.until = at + WAIT_MS;
    } else {
      pick(mover, at);
    }
  };

  return {
    look: (index: number) => present(movers[index], "a mover").look,
    /**
     * Does what is due by `at`: which movers look different now, which began to react to a tap, and
     * when to come again.
     */
    next(at: number) {
      const changed: Array<number> = [];
      const started: Array<number> = [];
      for (const [index, mover] of movers.entries()) {
        // After a long halt, such as a computer asleep, it does not catch up.
        if (at - mover.until > 1000) {
          mover.until = at;
        }
        while (mover.until <= at) {
          const reacting = mover.tapping;
          step(mover, mover.until);
          if (mover.tapping && !reacting) {
            started.push(index);
          }
        }
        const [was, look] = [mover.look, lookOf(mover, at)];
        mover.look = look;
        if (
          look.cell !== was.cell ||
          look.x !== was.x ||
          look.y !== was.y ||
          look.mix !== was.mix ||
          (look.mix > 0 && look.into !== was.into)
        ) {
          changed.push(index);
        }
      }
      // What fades changes all the time.
      const wake = Math.min(...movers.map(({ clip, until }) => (clip?.blend ? at : until)));
      return { changed, started, wake };
    },
    tap(index: number, at: number) {
      const mover = present(movers[index], "a mover");
      if (mover.tapping) {
        return;
      }
      if (mover.clip) {
        mover.tapped = true;
      } else if (stateOf(mover.data, mover.state).tap !== undefined) {
        mover.tapped = true;
        mover.until = at;
      }
    },
    // After a pause of `ms`, everything goes on where it was.
    shift(ms: number) {
      for (const mover of movers) {
        mover.until += ms;
      }
    },
  };
}

type Box = readonly [left: number, top: number, right: number, bottom: number];

const join = (a: Box | undefined, b: Box | undefined): Box | undefined =>
  a && b
    ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]
    : (a ?? b);
const touch = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

// Draws the movers over `picture`, the <img> of the map, until what it gives back is called.
function showLife(picture: HTMLImageElement, sheet: HTMLImageElement, data: Life) {
  const host = present(picture.parentElement, "the box of the map");
  const small = sheet.naturalWidth / data.width;
  const movers = createMovers(data.movers, performance.now());

  const boxOf = (cell: number | undefined, dx = 0, dy = 0): Box | undefined => {
    const [, , width = 0, height = 0, x = 0, y = 0] = data.cells[cell ?? -1] ?? [];
    return width ? [x + dx, y + dy, x + dx + width, y + dy + height] : undefined;
  };
  // Each mover has a canvas as large as all that it ever covers, so the screen puts them together and
  // only what moves is drawn again.
  const layers = data.movers.map((mover) => {
    let box = boxOf(mover.under);
    for (const { at: [x = 0, y = 0] = [], cell, next, tap } of Object.values(mover.states).map(
      (state) => present(state, "a state"),
    )) {
      box = join(box, boxOf(cell, x, y));
      for (const name of [...next.map(([clip]) => String(clip)), tap ?? ""]) {
        for (const [one, , dx = 0, dy = 0] of mover.clips[name]?.frames ?? []) {
          box = join(box, boxOf(one, x + dx, y + dy));
        }
      }
    }
    const [left, top, right, bottom] = present(box, "a cell");
    const canvas = document.createElement("canvas");
    canvas.style.cssText = `position:absolute;left:${(left / WIDTH) * 100}%;top:${(top / HEIGHT) * 100}%;width:${((right - left) / WIDTH) * 100}%;aspect-ratio:${right - left}/${bottom - top}`;
    return {
      canvas,
      context: present(canvas.getContext("2d"), "a 2D canvas"),
      box: [left, top, right, bottom] as const,
    };
  });

  const paint = (index: number) => {
    const { canvas, context, box } = present(layers[index], "a layer");
    const { cell, x, y, into, mix } = movers.look(index);
    const scale = canvas.width / (box[2] - box[0]);
    const draw = (one: number | undefined, dx: number, dy: number, alpha: number) => {
      const [sx = 0, sy = 0, width = 0, height = 0, left = 0, top = 0] =
        data.cells[one ?? -1] ?? [];
      if (width && alpha) {
        context.globalAlpha = alpha;
        context.drawImage(
          sheet,
          sx * small,
          sy * small,
          width * small,
          height * small,
          (left + dx - box[0]) * scale,
          (top + dy - box[1]) * scale,
          width * scale,
          height * scale,
        );
      }
    };
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (cell >= 0) {
      draw(data.movers[index]?.under, 0, 0, 1);
    }
    draw(cell, x, y, 1 - mix);
    // Added up, two pictures that fade give the one between them, also at their soft edges.
    context.globalCompositeOperation = "lighter";
    draw(into, x, y, mix);
    context.globalCompositeOperation = "source-over";
  };

  // As many pixels as the screen shows, and no more than the sheet has.
  const size = () => {
    const shown = picture.getBoundingClientRect().width * devicePixelRatio;
    const scale = Math.min(shown / WIDTH, small);
    for (const [index, { canvas, context, box }] of layers.entries()) {
      canvas.width = Math.round((box[2] - box[0]) * scale);
      canvas.height = Math.round((box[3] - box[1]) * scale);
      context.imageSmoothingQuality = "high";
      paint(index);
    }
  };

  let timer = 0;
  let frame = 0;
  // Since when it has waited for a card or a hidden tab.
  let paused: number | undefined;
  const halt = () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
  // By the time of the screen's picture, which is steadier than the clock.
  const tick = (now: number) => {
    const { changed, started, wake } = movers.next(now);
    for (const index of changed) {
      paint(index);
    }
    // Heard as the hop starts, which may be a moment after the tap. Oyen and people say nothing.
    for (const index of started) {
      const kind = data.movers[index]?.kind;
      if (kind === "hen" || kind === "chick") {
        play(kind === "hen" ? "cluck" : "cheep");
      }
    }
    if (wake - now < SOON_MS) {
      frame = requestAnimationFrame(tick);
      return;
    }
    timer = window.setTimeout(
      () => {
        frame = requestAnimationFrame(tick);
      },
      wake - now - SOON_MS,
    );
  };
  const run = () => {
    halt();
    frame = requestAnimationFrame(tick);
  };
  const look = () => {
    const stop = document.hidden || document.querySelector("dialog[open]") !== null;
    if (stop && paused === undefined) {
      paused = performance.now();
      halt();
    } else if (!stop && paused !== undefined) {
      movers.shift(performance.now() - paused);
      paused = undefined;
      run();
    }
  };

  const tap = (event: MouseEvent) => {
    const shown = picture.getBoundingClientRect();
    const x = ((event.clientX - shown.left) / shown.width) * WIDTH;
    const y = HEIGHT - ((shown.bottom - event.clientY) / shown.width) * WIDTH;
    let nearest: number | undefined;
    let best = Infinity;
    for (const [index, mover] of data.movers.entries()) {
      if (calm(mover)) {
        continue;
      }
      const { cell, x: dx, y: dy } = movers.look(index);
      // Where the animal is. Oyen stays in place, and each of his cells is only what changes of him.
      const own = cell < 0 ? boxOf(mover.under) : boxOf(cell, dx, dy);
      const box = mover.under === undefined ? layers[index]?.box : own;
      if (!box || !touch([x - REACH, y - REACH, x + REACH, y + REACH], box)) {
        continue;
      }
      const far = Math.hypot(x - (box[0] + box[2]) / 2, y - (box[1] + box[3]) / 2);
      if (far < best) {
        [nearest, best] = [index, far];
      }
    }
    if (nearest !== undefined && paused === undefined) {
      movers.tap(nearest, performance.now());
      run();
    }
  };

  // The screen is drawn again after its new size, so this waits for that.
  let sizing = 0;
  const resized = () => {
    clearTimeout(sizing);
    sizing = window.setTimeout(size, 100);
  };
  const dialogs = new MutationObserver(look);

  const all = document.createElement("div");
  all.className = "map-life";
  // The box of the picture.
  all.style.cssText = `position:absolute;bottom:0;width:100%;aspect-ratio:${WIDTH}/${HEIGHT}`;
  all.ariaHidden = "true";
  all.append(...layers.map(({ canvas }) => canvas));
  host.append(all);
  size();
  run();
  look();
  dialogs.observe(document.body, { subtree: true, childList: true, attributeFilter: ["open"] });
  document.addEventListener("visibilitychange", look);
  window.addEventListener("resize", resized);
  host.addEventListener("click", tap);

  return () => {
    halt();
    clearTimeout(sizing);
    dialogs.disconnect();
    document.removeEventListener("visibilitychange", look);
    window.removeEventListener("resize", resized);
    host.removeEventListener("click", tap);
    // WebKit keeps the memory of a canvas until it has no size.
    for (const { canvas } of layers) {
      canvas.width = 0;
    }
    all.remove();
    sheet.removeAttribute("src");
  };
}

// The sheet that is as sharp as the map which the browser took, and the movers from it. Gives back
// what stops them. A sheet that does not come leaves the map as it is.
export function moveMap(
  picture: HTMLImageElement,
  art: { readonly data: Life; readonly small: string; readonly large: string },
) {
  let stop: (() => void) | undefined;
  let wanted: string | undefined;
  let gone = false;
  const load = () => {
    const src = picture.currentSrc.includes("-large") ? art.large : art.small;
    if (src === wanted) {
      return;
    }
    wanted = src;
    const sheet = new Image();
    sheet.src = src;
    sheet.decode().then(
      () => {
        if (!gone && wanted === src) {
          stop?.();
          stop = showLife(picture, sheet, art.data);
        }
      },
      () => {},
    );
  };
  // Again when a larger screen takes the large map.
  picture.addEventListener("load", load);
  load();
  return () => {
    gone = true;
    picture.removeEventListener("load", load);
    stop?.();
  };
}
