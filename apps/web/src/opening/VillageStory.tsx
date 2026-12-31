// The pictures of the story before the choice: still pictures of the village, whose people blink.
import { Show } from "solid-js";
import { Layers } from "../ui/layers";
import type { Screen } from "../ui/screen";
import { preloadSharp } from "../ui/sharp";
import { placeIn, VillagePicture } from "../ui/VillagePicture";
import { Coming, preloadComing } from "./Coming";
// Made by design/3d/warung-look-3/scripts/story.py.
import firstLarge from "./story-1-large.webp";
import first from "./story-1.webp";
import secondLarge from "./story-2-large.webp";
import second from "./story-2.webp";
import thirdLarge from "./story-3-large.webp";
import third from "./story-3.webp";
import fourthLarge from "./story-4-large.webp";
import fourth from "./story-4.webp";
import { sum, Texts } from "./sum";

export type Picture = 1 | 2 | 3 | 4;

const PICTURES = {
  1: { picture: first, large: firstLarge },
  2: { picture: second, large: secondLarge },
  3: { picture: third, large: thirdLarge },
  4: { picture: fourth, large: fourthLarge },
};
const NUMBERS = [1, 2, 3, 4] as const;

export const preloadStory = () => {
  for (const picture of Object.values(PICTURES)) {
    preloadSharp(picture);
  }
  void preloadComing();
};

export function VillageStory(props: {
  picture: Picture;
  screen: Screen;
  thinks: boolean;
  stood: boolean;
}) {
  const thought = () => {
    const { view, wide } = props.screen;
    const { left, bottom } = placeIn(props.screen, 584, 292);
    return wide
      ? sum(left, view.height - bottom - 72, false)
      : sum(Math.min(left, view.width - 212), view.height - bottom - 60, true);
  };
  return (
    <>
      {NUMBERS.map((number) => (
        <VillagePicture
          name={`${number}`}
          {...PICTURES[number]}
          screen={props.screen}
          hidden={props.picture !== number}
        >
          {number === 1 && <Coming stood={props.stood} />}
        </VillagePicture>
      ))}
      <Show when={props.thinks}>
        <Layers layers={thought().layers} />
        <Texts texts={thought().texts} />
      </Show>
    </>
  );
}
