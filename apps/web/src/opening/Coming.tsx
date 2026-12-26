// Bimo and Tala walk into the first picture of the story, stop and wave, and Nenek waves back. Their
// movement is a strip of pictures, and a sharper picture takes over when they stand.
import { createSignal, onSettled } from "solid-js";
import { HEIGHT, WIDTH } from "../ui/VillagePicture";
import bimoShadow from "./bimo-shadow-coming.webp";
import bimoThere from "./bimo-there.webp";
import bimo from "./bimo-coming.webp";
// Made by design/3d/warung-look-3/scripts/story.py. A place is the left, the bottom, the width and the
// height in the picture. `step` is how far one picture of the walk goes, and `stops` is how far a child
// still has to go in each picture of stopping.
import places from "./coming.json";
import nenek from "./nenek-coming.webp";
import talaShadow from "./tala-shadow-coming.webp";
import talaThere from "./tala-there.webp";
import tala from "./tala-coming.webp";
import "./coming.css";

const SOURCES = [bimo, bimoShadow, bimoThere, nenek, tala, talaShadow, talaThere];

// The strip of a child, as in story.py: a round of the walk, stopping, and a hand that waves.
const ROUND = 40;
const STOPS = places.stops.bimo.length;
const CHILD_GRID = [8, 9] as const;
const NENEK_GRID = [3, 3] as const;
const WALK_MS = 1000 / 60;
const SLOW_MS = 1000 / 30;
// 3 rounds and a half, which end as the left foot lands.
const WALKED = ROUND * 3.5;
// Half of the time that a foot stands, in pictures: the body is this far behind the foot that lands.
const BEHIND = 11.2;
// The hand goes to one side and back, and then to the other side.
const WAVE = [0, 1, 2, 3, 4, 4, 3, 2, 1, 0, 5, 6, 7, 8, 8, 7, 6, 5];
const waves = (times: number, first: number) =>
  Array.from({ length: WAVE.length * times }, (_, i) => ({
    picture: first + (WAVE[i % WAVE.length] ?? 0),
    ms: SLOW_MS,
    left: 0,
  }));

type Place = ReadonlyArray<number>;
// `left`: how far it still has to go.
type Shown = { readonly picture: number; readonly ms: number; readonly left: number };

const comes = (who: "bimo" | "tala"): Array<Shown> => [
  ...Array.from({ length: WALKED }, (_, i) => ({
    picture: (i + ROUND / 2) % ROUND,
    ms: WALK_MS,
    left: (WALKED - i + BEHIND) * places.step[who],
  })),
  ...places.stops[who].map((left, i) => ({ picture: ROUND + i, ms: SLOW_MS, left: -left })),
  ...waves(4, ROUND + STOPS),
];
const lengthOf = (shown: ReadonlyArray<Shown>) => shown.reduce((sum, { ms }) => sum + ms, 0);

const inPicture = ([left = 0, bottom = 0, width = 0, height = 0]: Place) => ({
  left: `${(left / WIDTH) * 100}%`,
  bottom: `${(bottom / HEIGHT) * 100}%`,
  width: `${(width / WIDTH) * 100}%`,
  height: `${(height / HEIGHT) * 100}%`,
});

// One animation for the picture and the place, so that a foot stays where it landed.
function run(
  strip: HTMLElement,
  shown: ReadonlyArray<Shown>,
  width: number,
  [columns, rows]: readonly [number, number],
  delay: number,
) {
  const all = lengthOf(shown);
  let at = 0;
  const keyframes = shown.map(({ picture, ms, left }) => {
    // Half a frame early, or a screen could show one picture twice and leave out the next.
    const offset = Math.max(0, at - WALK_MS / 2) / all;
    at += ms;
    return {
      offset,
      easing: "step-end",
      visibility: "visible",
      transform: `translateX(${(-left / width) * 100}%)`,
      backgroundPosition: `${((picture % columns) / (columns - 1)) * 100}% ${
        (Math.floor(picture / columns) / (rows - 1)) * 100
      }%`,
    };
  });
  strip.animate([...keyframes, { ...keyframes.at(-1), offset: 1 }], {
    duration: all,
    delay,
    fill: "backwards",
  });
}

export const preloadComing = () =>
  Promise.allSettled(SOURCES.map((src) => Object.assign(new Image(), { src }).decode()));

const CHILDREN = [
  // Not in step with Bimo.
  { who: "tala", strip: tala, shadow: talaShadow, there: talaThere, delay: 170 },
  { who: "bimo", strip: bimo, shadow: bimoShadow, there: bimoThere, delay: 0 },
] as const;

export function Coming() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Nobody is there until all of them can be drawn.
  const [ready, setReady] = createSignal(still);
  const starts: Array<() => void> = [];

  onSettled(() => {
    let gone = false;
    if (!still) {
      void preloadComing().then(() => {
        if (!gone) {
          setReady(true);
          starts.forEach((start) => start());
        }
      });
    }
    return () => {
      gone = true;
    };
  });

  return (
    <span class={["coming", { "coming-ready": ready() }]}>
      <span
        class="coming-strip"
        style={{
          ...inPicture(places.nenek),
          "background-image": `url("${nenek}")`,
          "background-size": "300% 300%",
        }}
        ref={(hand) => starts.push(() => run(hand, waves(7, 0), 1, NENEK_GRID, 800))}
      />
      {CHILDREN.map(({ who, strip, shadow, there, delay }) => {
        const start = (place: Place) => (element: HTMLElement) =>
          starts.push(() => run(element, comes(who), place[2] ?? 1, CHILD_GRID, delay));
        return (
          <>
            <span
              class="coming-strip"
              style={{ ...inPicture(places.shadows[who]), "background-image": `url("${shadow}")` }}
              ref={start(places.shadows[who])}
            />
            <span
              class={["coming-strip", `coming-${who}`]}
              style={{ ...inPicture(places[who]), "background-image": `url("${strip}")` }}
              ref={start(places[who])}
            />
            <span
              class={["coming-there", `coming-there-${who}`]}
              style={{ ...inPicture(places.stills[who]), "background-image": `url("${there}")` }}
              ref={(element) =>
                starts.push(() => {
                  element.animate(
                    { visibility: ["hidden", "hidden"] },
                    { duration: lengthOf(comes(who)), delay, fill: "backwards" },
                  );
                })
              }
            />
          </>
        );
      })}
    </span>
  );
}
