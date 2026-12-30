// The still pictures of the village behind a screen, and the people in them, who blink: their shut
// eyes lie over the open ones for a moment.
import { For } from "solid-js";
import type { JSX } from "@solidjs/web";
import { present } from "../present";
// Made by design/3d/warung-look-3/scripts/story.py, as the pictures. A pair of eyes is its middle,
// from the bottom left of its picture, and its place in shut.webp.
import places from "./eyes.json";
import sheet from "./shut.webp";
import type { Screen } from "./screen";
import { sharpOn, smallOnly } from "./sharp";
import type { Sharp } from "./sharp";
import "./village-picture.css";

const CELL = { width: 360, height: 192 };
const COUNT = Object.values(places).flat().length;

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

// Eyes with a sheet of their own, which only the world that shows them downloads.
export type Blinking = {
  readonly eyes: ReadonlyArray<ReadonlyArray<number>>;
  readonly sheet: string;
  // Pairs of eyes in the sheet.
  readonly cells: number;
};

// Which eyes are in a picture: by name, those of the sheet of World 1, or `eyes` of another sheet.
type Faces = { readonly name?: keyof typeof places; readonly eyes?: Blinking };

// A still picture and the eyes in it.
export type Still = Faces & Sharp;

export function ShutEyes(
  props: Faces & {
    // The size of the picture in the units of its places, and pixels of the sheet in one unit.
    width: number;
    height: number;
    scale: number;
  },
) {
  const art = (): Blinking =>
    props.eyes ?? { eyes: places[present(props.name, "a picture")], sheet, cells: COUNT };
  return (
    <For each={art().eyes}>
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
              "background-image": `url("${art().sheet}")`,
              "background-size": `100% ${art().cells * 100}%`,
              "background-position": `0 ${percent(index, art().cells - 1)}`,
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
// Up to 936 x 390 the feet and the words over the heads both fit. In a lower window, as beside the bars of
// a browser, the picture sinks, so that the feet go out and not the words.
export function placeIn({ view, wide }: Screen, x: number, y: number) {
  const unit = view.width / WIDTH;
  const sunk = Math.max(0, unit - 936 / WIDTH) * 390;
  return { left: x * unit, bottom: (y - (wide ? BELOW : 0)) * unit - sunk };
}

export function VillagePicture(
  props: Still & {
    screen: Screen;
    hidden?: boolean;
    // Drawn on the picture, under the shut eyes.
    children?: JSX.Element;
  },
) {
  const sharp = () => sharpOn(props, props.screen.view.width * props.screen.scale);
  return (
    <div class="village-picture" hidden={props.hidden}>
      <div
        style={{
          height: `${(props.screen.view.width * HEIGHT) / WIDTH}px`,
          bottom: `${placeIn(props.screen, 0, 0).bottom}px`,
        }}
      >
        {/* Decoded with the tap, so that no empty sky comes between two pictures. */}
        <img
          sizes={sharp().sizes}
          srcset={sharp().srcset}
          src={props.picture}
          alt=""
          decoding="sync"
          onError={smallOnly}
        />
        {props.children}
        <ShutEyes name={props.name} eyes={props.eyes} width={WIDTH} height={HEIGHT} scale={3} />
      </div>
    </div>
  );
}
