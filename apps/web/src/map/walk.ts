// The child on the road of a map, who walks or runs to the stage that was tapped, and by themselves
// to one that has just opened.
import type { World } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { createSignal, onSettled, untrack } from "solid-js";
import { present } from "../present";
import type { Gait, Strips, VillageRoadWay } from "./road";

// A walk wants to take this long. A far one takes longer, because the run has a top speed.
const WANTED_MS = 1900;
// Pictures that are not there so long after a walk is asked for: the child is at its end at once.
const LATE_MS = 1000;
const REST_MS = 400;
// A second tap sooner than this is the other half of a double tap.
const DOUBLE_MS = 600;
// Meters a second: the step at its easy pace and at its fastest, and the run likewise.
const [EASY, STEPPING, RUNNING, FASTEST] = [1.4, 1.6, 2.4, 3.6];

// Per world: the stage the child was last at, -1 for the start of the road, and the newest open stage
// then. None for a map that was not open in this visit.
const last = new Map<World<StageId>, { at: number; newest?: number }>();

/** How the child goes `meters`: a step or a run, and at which speed. */
export function gaitFor(meters: number) {
  const wanted = (meters * 1000) / WANTED_MS;
  const gait: Gait = wanted <= STEPPING ? "step" : "run";
  const speed =
    gait === "step" ? Math.max(EASY, wanted) : Math.min(FASTEST, Math.max(RUNNING, wanted));
  return { gait, speed };
}

/** How a walk on this road goes, from `start` to `end`, `ms` after it began. */
export function walkAt(
  road: VillageRoadWay,
  strips: Strips,
  start: number,
  end: number,
  ms: number,
) {
  const from = road.meters(start);
  const way = road.meters(end) - from;
  const { gait, speed } = gaitFor(Math.abs(way));
  const { stride, pictures } = strips[gait];
  const gone = (ms * speed) / 1000;
  return {
    far: road.units(from + Math.sign(way) * gone),
    gait,
    // The one nearest to the distance gone, so a planted foot is off by half a picture at most.
    picture: Math.round(gone / (stride / pictures)) % pictures,
    done: gone >= Math.abs(way) - 1e-9,
  };
}

/** The block of a strip for this slope of the road. `back`: they go to the left. */
export function blockOf(slope: number, back: boolean) {
  const turn = Math.abs(slope) < 0.35 ? 0 : Math.sign(slope);
  // To the left the road goes the other way: what comes toward the player goes away.
  return back ? 4 - turn : 1 + turn;
}

type Shown = {
  far: number;
  // On the way, or about to be.
  busy: boolean;
  // The dots stay colored at least up to here, while the child walks to a stage that just opened.
  floor?: number;
  walking?: { gait: Gait; picture: number; back: boolean };
};

// The walk under way: where to, what opens there, and when it was last tapped.
type Trip = { to: number; wish?: () => void; tapped?: number };

export function createWalk(
  world: World<StageId>,
  road: VillageRoadWay,
  strips: Strips,
  options: {
    // The newest open stage.
    current: () => number;
    // Settles once the child can be drawn walking.
    pictures: () => Promise<void>;
    // No walk: the child is at a stage at once.
    still: boolean;
  },
) {
  const { still } = options;
  const stand = (stage: number) =>
    stage < 0 ? 0 : present(road.stands[stage], "a place to stand");
  const newest = untrack(options.current);
  const known = last.get(world);
  // They go somewhere by themselves: in through the sign, or on to a stage that has just opened.
  const due = known !== undefined && (known.at < 0 || (known.newest ?? newest) < newest);
  const to = known && !due ? Math.min(known.at, newest) : newest;
  last.set(world, { at: to, newest });
  let now: Shown = { far: stand(known && due && !still ? known.at : to), busy: due && !still };
  const [shown, setShown] = createSignal(now);
  const show = (next: Shown) => {
    now = next;
    setShown(next);
  };
  let trip: Trip | undefined;
  let loaded: Promise<void>;
  let frame = 0;
  let late: ReturnType<typeof setTimeout> | undefined;

  const stop = () => {
    cancelAnimationFrame(frame);
    clearTimeout(late);
    trip = undefined;
  };
  const arrive = (far: number, wish?: () => void) => {
    stop();
    show({ far, busy: false });
    // Settings, a message card and the turn-phone screen are all modal dialogs: nothing opens over one.
    if (wish && !document.querySelector("dialog[open]")) {
      wish();
    }
  };

  const walkTo = (end: number, wish?: () => void, rest = 0, floor?: number) => {
    stop();
    const start = now.far;
    const since = performance.now() + rest;
    const mine: Trip = { to: end, wish, tapped: wish && performance.now() };
    trip = mine;
    const finish = () => arrive(end, mine.wish);
    late = setTimeout(finish, LATE_MS);
    show({ ...now, busy: true, floor });
    loaded.then(
      () => {
        if (trip !== mine) {
          return;
        }
        clearTimeout(late);
        const begin = Math.max(since, performance.now());
        // By the time of the screen's picture, which is steadier than the clock.
        const step = (at: number) => {
          const ms = at - begin;
          const { far, gait, picture, done } = walkAt(road, strips, start, end, ms);
          if (done) {
            return finish();
          }
          if (ms > 0) {
            show({ far, busy: true, floor, walking: { gait, picture, back: end < start } });
          }
          frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      () => trip === mine && finish(),
    );
  };

  // To a place on the road, because of a tap.
  const send = (end: number, wish: () => void) => {
    if (trip?.to === end && trip.tapped !== undefined) {
      if (performance.now() - trip.tapped >= DOUBLE_MS) {
        arrive(end, wish);
      }
    } else if (still || now.far === end) {
      arrive(end, wish);
    } else if (trip?.to === end) {
      Object.assign(trip, { wish, tapped: performance.now() });
    } else {
      walkTo(end, wish);
    }
  };

  onSettled(() => {
    loaded = options.pictures();
    loaded.catch(() => {});
    if (due && !still) {
      walkTo(
        stand(to),
        undefined,
        REST_MS,
        known.newest === undefined ? undefined : stand(known.newest),
      );
    }
    return stop;
  });

  return {
    far: () => shown().far,
    dots: () => {
      const { far, floor } = shown();
      return floor === undefined ? stand(options.current()) : Math.max(floor, far);
    },
    // The picture of the walk. Undefined while they stand.
    walking: () => shown().walking,
    arrived: () => !shown().busy,
    // The child may walk on, but nothing opens: the map stays up while the one asked for downloads.
    forget: () => {
      if (trip) {
        trip.wish = trip.tapped = undefined;
      }
    },
    go: (stage: number, then: () => void) => {
      last.set(world, { at: stage, newest });
      send(stand(stage), then);
    },
    /** To the sign, and on to the map of the world `next`. */
    leave: (next: World<StageId>, then: () => void) =>
      send(road.end, () => {
        // They come in there at the start of its road, and back here they stand at the newest stage.
        last.set(next, { at: -1 });
        last.delete(world);
        then();
      }),
  };
}
