// Scene 5 of the story, "Toko yang lebih besar": why Nenek opens a hypermarket, and that she shares the work
// (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storyhypermarket.py.
import firstLarge from "./scene-hypermarket-1-large.webp";
import first from "./scene-hypermarket-1.webp";
import secondLarge from "./scene-hypermarket-2-large.webp";
import second from "./scene-hypermarket-2.webp";
import eyes from "./scene-hypermarket-eyes.json";
import sheet from "./scene-hypermarket-shut.webp";
import { bubble, rows, stills } from "./stills";

// Her tail points left here: a bubble that ends over her would leave a small phone.
const NENEK = bubble("left", 290, 285);

export const story: Story = {
  name: "hypermarket",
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
      text: m.story_hypermarket_1,
      breaks: rows(4),
      picture: 1,
      who: "customer",
      place: bubble("left", 110, 290),
    },
    {
      text: m.story_hypermarket_2,
      breaks: rows(4),
      picture: 1,
      who: "nenek",
      place: bubble("right", 570, 285),
    },
    {
      text: m.story_hypermarket_3,
      breaks: rows(5),
      picture: 2,
      who: "nenek",
      tail: "left",
      place: NENEK,
    },
    {
      text: m.story_hypermarket_4,
      breaks: rows(3, 7),
      picture: 2,
      who: "tala",
      tail: "right",
      place: bubble("right", 560, 285),
    },
    {
      text: m.story_hypermarket_5,
      breaks: rows(5),
      picture: 2,
      who: "nenek",
      tail: "left",
      place: NENEK,
    },
  ],
};
