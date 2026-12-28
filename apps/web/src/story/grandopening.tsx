// Scene 6 of the story, "Hari pembukaan": the hypermarket opens before the first shift of 5-1, and small sellers
// may sell there too (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storygrandopening.py.
import firstLarge from "./scene-grandopening-1-large.webp";
import first from "./scene-grandopening-1.webp";
import secondLarge from "./scene-grandopening-2-large.webp";
import second from "./scene-grandopening-2.webp";
import eyes from "./scene-grandopening-eyes.json";
import sheet from "./scene-grandopening-shut.webp";
import { bubble, rows, stills } from "./stills";

const NENEK = bubble("left", 372, 298);

export const story: Story = {
  name: "grandopening",
  pictures: stills(
    [
      { picture: first, large: firstLarge },
      { picture: second, large: secondLarge },
    ],
    eyes,
    sheet,
  ),
  lines: [
    {
      text: m.story_grandopening_1,
      breaks: rows(5),
      picture: 1,
      who: "nenek",
      tail: "left",
      place: NENEK,
    },
    {
      text: m.story_grandopening_2,
      breaks: rows(4, 8),
      picture: 1,
      who: "nenek",
      tail: "left",
      place: NENEK,
    },
    {
      text: m.story_grandopening_3,
      breaks: rows(6),
      picture: 1,
      who: "customer",
      place: bubble("left", 205, 303),
    },
    {
      text: m.story_grandopening_4,
      breaks: rows(2),
      picture: 2,
      who: "bimo",
      tail: "right",
      place: bubble("right", 608, 310),
    },
  ],
};
