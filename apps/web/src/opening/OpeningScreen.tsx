// The story before the choice, as OpeningScreen of the mockup: the first scene of StoryScreen.
import { createSignal, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import { asked2d } from "../shift/view";
import type { Screen } from "../ui/screen";
import { placeIn } from "../ui/VillagePicture";
import type { Picture } from "./art";
import type * as Flat from "./FlatStory";
import { StoryScreen } from "./StoryScreen";
import type { Scene } from "./StoryScreen";
import { preloadStory, VillageStory } from "./VillageStory";

// Asked for before the story is, by a child who will see it.
export const preload = () => {
  if (!asked2d) {
    preloadStory();
  }
};

// Where Nenek's bubble ends and hangs in 2D, on a wide and on a small phone.
const FLAT_BUBBLE = {
  2: [
    [566, 42],
    [440, 40],
  ],
  3: [
    [404, 44],
    [318, 44],
  ],
  4: [
    [356, 54],
    [266, 40],
  ],
} as const;
// Where it ends and stands in the pictures of the village.
const BUBBLE = { 2: [622, 268], 3: [478, 272], 4: [352, 318] } as const;

// The place of the words on the whole screen: a sign without a speaker, and then Nenek's bubble.
function wordsPlace(picture: Picture, screen: Screen) {
  const { wide, view, base, stageLeft, lift } = screen;
  if (picture === 1) {
    const top = wide ? 44 : 40;
    return asked2d
      ? { left: `${stageLeft + (wide ? 34 : 20)}px`, top: `${view.height - base.height + top}px` }
      : { left: `${wide ? 34 : 20}px`, bottom: `${placeIn(screen, 0, 312).bottom}px` };
  }
  if (asked2d) {
    const [end, top] = FLAT_BUBBLE[picture][wide ? 0 : 1];
    return {
      right: `${view.width - stageLeft - end}px`,
      top: `${view.height - lift - base.height + top}px`,
    };
  }
  const [end, over] = BUBBLE[picture];
  const { left, bottom } = placeIn(screen, end, over);
  return { right: `${view.width - left}px`, bottom: `${bottom}px` };
}

// Bimo's bubble starts beside his head, so its tail points left at him.
function bimoPlace(screen: Screen) {
  const { wide, view, base, stageLeft, lift } = screen;
  if (asked2d) {
    const [start, top] = wide ? [150, 102] : [98, 74];
    return { left: `${stageLeft + start}px`, top: `${view.height - lift - base.height + top}px` };
  }
  const { left, bottom } = placeIn(screen, 200, 262);
  return { left: `${left}px`, bottom: `${bottom}px` };
}

function Pictures(props: Parameters<Scene<Picture>["pictures"]>[0]) {
  // Nenek thinks of her sum only while she says her own line at the counter.
  const thinks = () => props.picture === 3 && props.who === "nenek";
  const [flat, setFlat] = createSignal<typeof Flat>();
  if (asked2d) {
    void import("./FlatStory").then(setFlat, () => {});
  }
  return asked2d ? (
    <Show when={flat()} keyed>
      {({ FlatStory }: typeof Flat) => (
        <FlatStory picture={props.picture} screen={props.screen} thinks={thinks()} />
      )}
    </Show>
  ) : (
    <VillageStory
      picture={props.picture}
      screen={props.screen}
      thinks={thinks()}
      // Bimo and Tala walk in only during the first line.
      stood={props.at > 0}
    />
  );
}

const OPENING: Scene<Picture> = {
  pictures: Pictures,
  lines: [
    {
      text: m.opening_1,
      breaks: [[3], [3, 7]],
      picture: 1,
      place: (screen) => wordsPlace(1, screen),
    },
    {
      text: m.opening_2,
      breaks: [[3], [3, 5]],
      picture: 1,
      place: (screen) => wordsPlace(1, screen),
    },
    {
      text: m.opening_3,
      breaks: [[3], [3]],
      picture: 2,
      who: "nenek",
      place: (screen) => wordsPlace(2, screen),
    },
    {
      text: m.opening_4,
      breaks: [[], [2]],
      picture: 3,
      who: "bimo",
      place: bimoPlace,
    },
    {
      text: m.opening_5,
      breaks: [
        [3, 6],
        [3, 6],
      ],
      picture: 3,
      who: "nenek",
      place: (screen) => wordsPlace(3, screen),
    },
    {
      text: m.opening_6,
      breaks: [[4], [2, 5]],
      picture: 4,
      who: "nenek",
      place: (screen) => wordsPlace(4, screen),
    },
  ],
};

export function OpeningScreen(props: { onDone: () => void }) {
  return <StoryScreen scene={OPENING} onDone={props.onDone} />;
}
