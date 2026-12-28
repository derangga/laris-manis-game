// What every scene shares: its still pictures, and where its bubbles are.
import { For } from "solid-js";
import type { Screen } from "../ui/screen";
import type { Sharp } from "../ui/sharp";
import { placeIn, VillagePicture } from "../ui/VillagePicture";

// The pictures that design/3d/warung-look-3/scripts/storymarket.py and its like make, in order, with
// their shut eyes. A line counts them from 1.
export function stills(
  pictures: ReadonlyArray<Sharp>,
  eyes: Readonly<Record<string, ReadonlyArray<ReadonlyArray<number>>>>,
  sheet: string,
) {
  const cells = Object.values(eyes).flat().length;
  return (props: { picture: number; screen: Screen }) => (
    <For each={pictures}>
      {(still, i) => (
        <VillagePicture
          {...still}
          eyes={{ eyes: eyes[i() + 1] ?? [], sheet, cells }}
          screen={props.screen}
          hidden={props.picture !== i() + 1}
        />
      )}
    </For>
  );
}

// Where a bubble starts or ends, over the head of who speaks, in the units of a picture.
export const bubble = (side: "left" | "right", x: number, over: number) => (screen: Screen) => {
  const { left, bottom } = placeIn(screen, x, over);
  return {
    ...(side === "left" ? { left: `${left}px` } : { right: `${screen.view.width - left}px` }),
    bottom: `${bottom}px`,
  };
};

// The same rows on a wide and on a small phone.
export const rows = (...starts: Array<number>) => [starts, starts] as const;
