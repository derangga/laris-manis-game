// The story before the choice, as OpeningScreen of the mockup: the first scene of StoryScreen.
import { m } from "../paraglide/messages.js";
import type { Screen } from "../ui/screen";
import { placeIn } from "../ui/VillagePicture";
import { StoryScreen } from "./StoryScreen";
import type { Scene } from "./StoryScreen";
import { preloadStory, VillageStory } from "./VillageStory";
import type { Picture } from "./VillageStory";

// Asked for before the story is, by a child who will see it.
export const preload = preloadStory;

// Where Nenek's bubble ends and stands in the pictures of the village.
const BUBBLE = { 2: [622, 268], 3: [478, 272], 4: [352, 318] } as const;

// The place of the words on the whole screen: a sign without a speaker, and then Nenek's bubble.
function wordsPlace(picture: Picture, screen: Screen) {
  if (picture === 1) {
    return { left: `${screen.wide ? 34 : 20}px`, bottom: `${placeIn(screen, 0, 312).bottom}px` };
  }
  const [end, over] = BUBBLE[picture];
  const { left, bottom } = placeIn(screen, end, over);
  return { right: `${screen.view.width - left}px`, bottom: `${bottom}px` };
}

// Bimo's bubble starts beside his head, so its tail points left at him.
function bimoPlace(screen: Screen) {
  const { left, bottom } = placeIn(screen, 200, 262);
  return { left: `${left}px`, bottom: `${bottom}px` };
}

function Pictures(props: Parameters<Scene<Picture>["pictures"]>[0]) {
  // Nenek thinks of her sum only while she says her own line at the counter.
  const thinks = () => props.picture === 3 && props.who === "nenek";
  return (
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
