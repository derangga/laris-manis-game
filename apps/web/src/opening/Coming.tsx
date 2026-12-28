// Bimo and Tala walk into the first picture of the story, stop and wave, and Nenek waves back. Their
// movement is a strip of pictures, and a sharper picture takes over when they stand.
import { createEffect, createSignal, onSettled } from "solid-js";
import { present } from "../present";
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

// The strip of a child, as in story.py: a round of the walk, stopping, and a hand that waves. All of it has
// 60 pictures per second.
const ROUND = 40;
const STOPS = places.stops.bimo.length;
const GRID = { child: [15, 7], nenek: [3, 7] } as const;
const PICTURE_MS = 1000 / 60;
// 3 rounds and a half, which end as the left foot lands.
const WALKED = ROUND * 3.5;
// Half of the time that a foot stands, in pictures: the body is this far behind the foot that lands.
const BEHIND = 11.2;

type Place = ReadonlyArray<number>;
// `left`: how far it still has to go.
type Shown = { readonly picture: number; readonly left: number };

// The hand goes to one side and to the other, in 0.6 s. The first and the last fifth of a second are
// smaller, so that it starts and ends softly.
const WAVE = 36;
const SOFT = 12;
const waves = (times: number, first: number): Array<Shown> =>
  Array.from({ length: WAVE * times + 1 }, (_, i) => {
    const part = Math.min(1, i / SOFT, (WAVE * times - i) / SOFT);
    const to = part * part * (3 - 2 * part) * Math.sin((2 * Math.PI * i) / WAVE);
    const off = places.wave.map((at) => Math.abs(at - to));
    return { picture: first + off.indexOf(Math.min(...off)), left: 0 };
  });

const comes = (who: "bimo" | "tala"): Array<Shown> => [
  ...Array.from({ length: WALKED }, (_, i) => ({
    picture: (i + ROUND / 2) % ROUND,
    left: (WALKED - i + BEHIND) * places.step[who],
  })),
  ...places.stops[who].map((left, i) => ({ picture: ROUND + i, left: -left })),
  ...waves(4, ROUND + STOPS),
];

const inPicture = ([left = 0, bottom = 0, width = 0, height = 0]: Place) => ({
  left: `${(left / WIDTH) * 100}%`,
  bottom: `${(bottom / HEIGHT) * 100}%`,
  width: `${(width / WIDTH) * 100}%`,
  height: `${(height / HEIGHT) * 100}%`,
});

// Draws the picture that is due, on a canvas as large as one picture. Safari drops frames when it has a
// whole strip on the screen, however little of it shows.
function draw(
  canvas: HTMLCanvasElement,
  src: string,
  shown: ReadonlyArray<Shown>,
  [columns, rows]: readonly [number, number],
  movement: Animation,
  delay: number,
) {
  const image = imageOf(src);
  const [width, height] = [image.naturalWidth / columns, image.naturalHeight / rows];
  // A strip that did not load is not drawn.
  const context = width ? canvas.getContext("2d") : null;
  Object.assign(canvas, { width, height });
  const tick = () => {
    const due = Math.floor((Number(movement.currentTime) - delay) / PICTURE_MS + 0.5);
    const { picture } = present(shown[Math.min(shown.length - 1, Math.max(0, due))], "a picture");
    if (canvas.dataset.picture !== `${picture}`) {
      canvas.dataset.picture = `${picture}`;
      const [x, y] = [(picture % columns) * width, Math.floor(picture / columns) * height];
      context?.clearRect(0, 0, width, height);
      context?.drawImage(image, x, y, width, height, 0, 0, width, height);
    }
    if (movement.playState !== "finished") {
      requestAnimationFrame(tick);
    }
  };
  tick();
}

// The same times for the picture and the place, so that a foot stays where it landed.
function run(
  strip: HTMLElement,
  src: string,
  shown: ReadonlyArray<Shown>,
  width: number,
  grid: readonly [number, number],
  delay: number,
) {
  const play = (frame: (shown: Shown) => Keyframe) => {
    const keyframes = shown.map((one, i) => ({
      // Half a frame early, or a screen could show one picture twice and leave out the next.
      offset: Math.max(0, i - 0.5) / shown.length,
      easing: "step-end",
      ...frame(one),
    }));
    return strip.animate([...keyframes, { ...keyframes.at(-1), offset: 1 }], {
      duration: shown.length * PICTURE_MS,
      delay,
      fill: "backwards",
    });
  };
  // On its own: in one animation with the movement, Safari moves nothing on the graphics processor.
  const movement = play(({ left }) => ({ transform: `translateX(${(-left / width) * 100}%)` }));
  play(() => ({ visibility: "visible" }));
  const canvas = present(strip.querySelector("canvas"), "the canvas of a strip");
  draw(canvas, src, shown, grid, movement, delay);
}

// Kept while the children walk, so that no strip is decoded again in the middle of it.
const images = new Map<string, HTMLImageElement>();
const imageOf = (src: string) => {
  const image = images.get(src) ?? Object.assign(new Image(), { src });
  images.set(src, image);
  return image;
};

export const preloadComing = () => Promise.allSettled(SOURCES.map((src) => imageOf(src).decode()));

const CHILDREN = [
  // Not in step with Bimo.
  { who: "tala", strip: tala, shadow: talaShadow, there: talaThere, delay: 170 },
  { who: "bimo", strip: bimo, shadow: bimoShadow, there: bimoThere, delay: 0 },
] as const;

// `stood`: the walk is over, also when it was still on its way.
export function Coming(props: { stood: boolean }) {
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
          if (!props.stood) {
            starts.forEach((start) => start());
          }
        }
      });
    }
    return () => {
      gone = true;
      images.clear();
    };
  });

  let coming!: HTMLSpanElement;
  createEffect(
    () => props.stood,
    (stood) => {
      if (stood) {
        // Without its animation, each child stands at the end of the walk.
        coming.getAnimations({ subtree: true }).forEach((one) => one.finish());
      }
    },
  );

  return (
    <span ref={(element) => (coming = element)} class={["coming", { "coming-ready": ready() }]}>
      <span
        class="coming-strip"
        style={inPicture(places.nenek)}
        ref={(hand) => starts.push(() => run(hand, nenek, waves(7, 0), 1, GRID.nenek, 800))}
      >
        <canvas />
      </span>
      {CHILDREN.map(({ who, strip, shadow, there, delay }) => {
        const start = (place: Place, src: string) => (element: HTMLElement) =>
          starts.push(() => run(element, src, comes(who), place[2] ?? 1, GRID.child, delay));
        return (
          <>
            <span
              class="coming-strip"
              style={inPicture(places.shadows[who])}
              ref={start(places.shadows[who], shadow)}
            >
              <canvas />
            </span>
            <span
              class={["coming-strip", `coming-${who}`]}
              style={inPicture(places[who])}
              ref={start(places[who], strip)}
            >
              <canvas />
            </span>
            <span
              class={["coming-there", `coming-there-${who}`]}
              style={{ ...inPicture(places.stills[who]), "background-image": `url("${there}")` }}
              ref={(element) =>
                starts.push(() => {
                  element.animate(
                    { visibility: ["hidden", "hidden"] },
                    { duration: comes(who).length * PICTURE_MS, delay, fill: "backwards" },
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
