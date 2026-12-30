// Scene 9 of the story, the ending: the bus home, the first warung, everyone there, the new aprons and
// the calculator, then the logo (docs/game-story.md).
import { logo } from "@laris/art/logo";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { play, playMusic } from "../sound/sound";
import { preloadSharp } from "../ui/sharp";
import type { Story } from "./before";
import "./ending.css";
// Made by design/3d/warung-look-3/scripts/storyending.py.
import firstLarge from "./scene-ending-1-large.webp";
import first from "./scene-ending-1.webp";
import secondLarge from "./scene-ending-2-large.webp";
import second from "./scene-ending-2.webp";
import thirdLarge from "./scene-ending-3-large.webp";
import third from "./scene-ending-3.webp";
import fourthLarge from "./scene-ending-4-large.webp";
import fourth from "./scene-ending-4.webp";
import fifthLarge from "./scene-ending-5-large.webp";
import fifth from "./scene-ending-5.webp";
import eyes from "./scene-ending-eyes.json";
import sheet from "./scene-ending-shut.webp";
import { bubble, rows, stills } from "./stills";

const PICTURES = [
  { picture: first, large: firstLarge },
  { picture: second, large: secondLarge },
  { picture: third, large: thirdLarge },
  { picture: fourth, large: fourthLarge },
  { picture: fifth, large: fifthLarge },
];
// A bubble of `lines` lines is never under the dots, also on a wide phone, which lifts everyone.
const under =
  (lines: number, place: ReturnType<typeof bubble>): ReturnType<typeof bubble> =>
  (screen) => {
    const style = place(screen);
    return { ...style, bottom: `min(${style.bottom}, 100% - ${51 + 25 * lines}px)` };
  };

// Downloaded ahead with the scene, once the ending is due.
for (const picture of PICTURES) {
  preloadSharp(picture);
}

export const story: Story = {
  name: "ending",
  // The bus sets off, and the music of the first warung says where it goes. Only `storyAgain` plays
  // this scene, so only that one calls this.
  sounds: () => {
    play("bus");
    playMusic("home");
  },
  pictures: stills(PICTURES, eyes, sheet),
  lines: [
    {
      text: m.story_ending_1,
      breaks: rows(4),
      picture: 1,
      who: "bimo",
      place: under(2, bubble("left", 351, 340)),
    },
    {
      text: m.story_ending_2,
      breaks: rows(3),
      picture: 1,
      who: "tala",
      tail: "right",
      place: under(2, bubble("right", 404, 340)),
    },
    {
      text: m.story_ending_3,
      breaks: rows(2, 4),
      picture: 2,
      who: "nenek",
      place: under(3, bubble("right", 680, 320)),
    },
    {
      text: m.story_ending_4,
      breaks: rows(2, 4),
      picture: 2,
      who: "nenek",
      place: under(3, bubble("right", 680, 320)),
    },
    {
      text: m.story_ending_5,
      breaks: rows(2),
      picture: 3,
      // At the side: the back row reaches up to the dots in the middle.
      place: () => ({ left: "16px", top: "34px" }),
    },
    {
      text: m.story_ending_6,
      breaks: rows(3, 6),
      picture: 3,
      who: "customer",
      place: under(3, bubble("left", 25, 310)),
    },
    {
      text: m.story_ending_7,
      breaks: rows(3, 6),
      picture: 4,
      who: "nenek",
      tail: "left",
      place: bubble("left", 496, 250),
    },
    {
      text: m.story_ending_8,
      breaks: rows(3, 6),
      picture: 4,
      who: "nenek",
      tail: "left",
      place: bubble("left", 496, 250),
    },
    {
      text: m.story_ending_9,
      breaks: rows(1, 2),
      picture: 5,
      who: "bimo",
      place: under(3, bubble("left", 186, 306)),
    },
    {
      text: m.story_ending_10,
      breaks: rows(4, 7),
      picture: 5,
      who: "nenek",
      place: under(3, bubble("right", 354, 313)),
    },
    {
      text: m.story_ending_11,
      breaks: rows(),
      picture: 5,
      who: "tala",
      tail: "right",
      place: bubble("right", 668, 345),
    },
    {
      text: m.story_ending_12,
      breaks: rows(3, 6),
      picture: 5,
      who: "nenek",
      place: under(3, bubble("right", 354, 313)),
    },
  ],
  closing: {
    words: m.game_name,
    View: () => (
      <div class="ending-logo">
        <Art drawings={[logo]} style={{ width: "200px", height: `${(200 * 236) / 460}px` }} />
      </div>
    ),
  },
};
