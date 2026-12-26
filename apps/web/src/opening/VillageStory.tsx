// The pictures of the story in the look of the village: still pictures, whose people blink.
import { Show } from "solid-js";
import { Layers } from "../ui/layers";
import type { Screen } from "../ui/screen";
import { placeIn, VillagePicture } from "../ui/VillagePicture";
import type { Picture } from "./art";
import { Coming, preloadComing } from "./Coming";
// Made by design/3d/warung-look-3/scripts/story.py.
import first from "./story-1.webp";
import second from "./story-2.webp";
import third from "./story-3.webp";
import fourth from "./story-4.webp";
import { sum, Texts } from "./sum";

const PICTURES = { 1: first, 2: second, 3: third, 4: fourth };
const NUMBERS = [1, 2, 3, 4] as const;

export const preloadStory = () => {
  for (const src of Object.values(PICTURES)) {
    Object.assign(new Image(), { fetchPriority: "low", src });
  }
  void preloadComing();
};

export function VillageStory(props: { picture: Picture; screen: Screen }) {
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
          picture={`${number}`}
          src={PICTURES[number]}
          screen={props.screen}
          hidden={props.picture !== number}
        >
          {number === 1 && <Coming />}
        </VillagePicture>
      ))}
      <Show when={props.picture === 3}>
        <Layers layers={thought().layers} />
        <Texts texts={thought().texts} />
      </Show>
    </>
  );
}
