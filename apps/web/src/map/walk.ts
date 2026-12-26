// The child on the road of a map, who walks to the next stage when it has just opened.
import type { World } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { createSignal, onSettled, untrack } from "solid-js";
import { present } from "../present";
import type { Strip, VillageRoadWay } from "./road";

// Of a walk without a stride: its speed on the road, and how far one of its pictures goes.
const SPEED = 0.1;
const PICTURE_LENGTH = 6.7;
const PICTURE_MS = 1000 / 60;
const REST_MS = 400;
// A slow connection must not leave the child behind.
const LATE_MS = 1500;

// The stage the child stood at when the map of a world was last open. None on its first map of a visit.
const last = new Map<World<StageId>, number>();

/** How a walk on this road goes, from `start` to `end`, after `ms` of it. */
export function walkAt(road: VillageRoadWay, strip: Strip, start: number, end: number, ms: number) {
  const { stride, pictures } = strip;
  // In meters on the ground with a stride, and else in units of the road.
  const measure = stride ? road.meters : (distance: number) => distance;
  const speed = stride ? stride / (pictures * PICTURE_MS) : SPEED;
  const walked = ms * speed;
  const to = measure(start) + walked;
  return {
    far: stride ? road.units(to) : to,
    picture: Math.floor(walked / (stride ? stride / pictures : PICTURE_LENGTH)) % pictures,
    done: to >= measure(end),
  };
}

/** `pictures` settles once the child can be drawn walking. */
export function createWalk(
  world: World<StageId>,
  road: VillageRoadWay,
  strip: Strip,
  current: () => number,
  pictures: () => Promise<void>,
) {
  const stand = (stage: number) => present(road.stands[stage], "a place to stand");
  const from = last.get(world);
  const to = untrack(current);
  last.set(world, to);
  const due =
    from !== undefined && from < to && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  // How far the child is. Undefined when they stand at the current stage.
  const [far, setFar] = createSignal(due ? stand(from) : undefined);
  const [picture, setPicture] = createSignal<number>();

  onSettled(() => {
    const loaded = pictures();
    if (!due) {
      loaded.catch(() => {});
      return;
    }
    const start = stand(from);
    const end = stand(to);
    let frame = 0;
    const arrive = () => {
      cancelAnimationFrame(frame);
      clearTimeout(late);
      setFar(undefined);
      setPicture(undefined);
    };
    const late = setTimeout(arrive, LATE_MS);
    let gone = false;
    loaded.then(() => {
      if (gone || untrack(far) === undefined) {
        return;
      }
      clearTimeout(late);
      const since = performance.now() + REST_MS;
      const step = () => {
        const ms = performance.now() - since;
        const now = walkAt(road, strip, start, end, Math.max(0, ms));
        if (now.done) {
          return arrive();
        }
        if (ms > 0) {
          setFar(now.far);
          setPicture(now.picture);
        }
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, arrive);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      clearTimeout(late);
    };
  });

  return {
    far: () => far() ?? stand(current()),
    // Of the walk. Undefined while they stand.
    picture,
    arrived: () => far() === undefined,
  };
}
