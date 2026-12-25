// The child on the road of World 1, who walks to the next stage when it has just opened.
import { createSignal, onSettled, untrack } from "solid-js";
import { present } from "../present";
import { STANDS } from "./road";

const SPEED = 0.1; // of the road, in a millisecond
const REST_MS = 400;
// A slow connection must not leave the child behind.
const LATE_MS = 1500;
// The walk is 10 pictures of two steps.
const PICTURES = 10;
const PICTURE_LENGTH = 6.7;

// The stage the child stood at when the map was last open. Undefined on the first map of a visit.
let last: number | undefined;

const stand = (stage: number) => present(STANDS[stage], "a place to stand");

/** `pictures` settles once the child can be drawn walking. */
export function createWalk(current: () => number, pictures: () => Promise<void>) {
  const from = last;
  const to = untrack(current);
  last = to;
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
        const walked = Math.max(0, performance.now() - since) * SPEED;
        if (start + walked >= end) {
          return arrive();
        }
        if (walked > 0) {
          setFar(start + walked);
          setPicture(Math.floor(walked / PICTURE_LENGTH) % PICTURES);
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
