// The still pictures of the village behind a screen, and the people in them, who blink: their shut
// eyes lie over the open ones for a moment.
import { For } from "solid-js";
import type { JSX } from "@solidjs/web";
// Made by design/3d/warung-look-3/scripts/story.py, as the pictures. A pair of eyes is its middle,
// from the bottom left of its picture, and its place in shut.webp.
import places from "./eyes.json";
import sheet from "./shut.webp";
import type { Screen } from "./screen";
import "./village-picture.css";

const CELL = { width: 204, height: 108 };
const COUNT = Object.values(places).flat().length;

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

export function ShutEyes(props: {
  picture: keyof typeof places;
  // The size of the picture in the units of its places, and pixels of the sheet in one unit.
  width: number;
  height: number;
  scale: number;
}) {
  return (
    <For each={places[props.picture]}>
      {([x = 0, y = 0, index = 0]) => {
        const [width, height] = [CELL.width / props.scale, CELL.height / props.scale];
        return (
          <span
            class="shut-eyes"
            style={{
              left: percent(x - width / 2, props.width),
              bottom: percent(y - height / 2, props.height),
              width: percent(width, props.width),
              height: percent(height, props.height),
              "background-image": `url("${sheet}")`,
              "background-size": `100% ${COUNT * 100}%`,
              "background-position": `0 ${percent(index, COUNT - 1)}`,
              // Nobody blinks together.
              "--blink": `${-1.7 * index}s`,
            }}
          />
        );
      }}
    </For>
  );
}

// A picture is as wide as the screen. Under the 390 of a wide phone it has some more ground, which
// lifts everyone over the larger buttons of a small phone.
export const [WIDTH, HEIGHT, BELOW] = [844, 800, 60];

// A place in a picture, given from its left and its bottom, from the left and the bottom of the screen.
export function placeIn({ view, wide }: Screen, x: number, y: number) {
  const unit = view.width / WIDTH;
  return { left: x * unit, bottom: (y - (wide ? BELOW : 0)) * unit };
}

export function VillagePicture(props: {
  picture: keyof typeof places;
  src: string;
  screen: Screen;
  hidden?: boolean;
  // Drawn on the picture, under the shut eyes.
  children?: JSX.Element;
}) {
  return (
    <div class="village-picture" hidden={props.hidden}>
      <div
        style={{
          height: `${(props.screen.view.width * HEIGHT) / WIDTH}px`,
          bottom: `${placeIn(props.screen, 0, 0).bottom}px`,
        }}
      >
        {/* Decoded with the tap, so that no empty sky comes between two pictures. */}
        <img src={props.src} alt="" decoding="sync" />
        {props.children}
        <ShutEyes picture={props.picture} width={WIDTH} height={HEIGHT} scale={1440 / WIDTH} />
      </div>
    </div>
  );
}
