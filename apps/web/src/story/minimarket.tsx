// Scene 4 of the story, "Alat pindai termurah": why the minimarket has a scanner that cannot add
// (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storyminimarket.py.
import firstLarge from "./scene-minimarket-1-large.webp";
import first from "./scene-minimarket-1.webp";
import secondLarge from "./scene-minimarket-2-large.webp";
import second from "./scene-minimarket-2.webp";
import eyes from "./scene-minimarket-eyes.json";
import sheet from "./scene-minimarket-shut.webp";
import { bubble, rows, stills } from "./stills";

// Her tail points left here: a bubble that ends over her would leave a small phone.
const NENEK = bubble("left", 290, 280);

// Its tail ends at the left of her bun, so that nobody takes the words for Bu Guru's or Pak Pos's.
const NENEK_BAKERY = bubble("right", 440, 275);

export const story: Story = {
  name: "minimarket",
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
      text: m.story_minimarket_1,
      breaks: rows(2, 4),
      picture: 1,
      who: "customer",
      place: bubble("left", 110, 265),
    },
    {
      text: m.story_minimarket_2,
      breaks: rows(4),
      picture: 1,
      who: "nenek",
      place: NENEK_BAKERY,
    },
    {
      text: m.story_minimarket_3,
      breaks: rows(4, 7),
      picture: 1,
      who: "customer",
      place: bubble("left", 270, 275),
    },
    {
      text: m.story_minimarket_4,
      breaks: rows(3, 6),
      picture: 1,
      who: "nenek",
      place: NENEK_BAKERY,
    },
    {
      text: m.story_minimarket_5,
      breaks: rows(2, 5),
      picture: 1,
      who: "nenek",
      place: NENEK_BAKERY,
    },
    {
      text: m.story_minimarket_6,
      breaks: rows(4),
      picture: 2,
      who: "nenek",
      tail: "left",
      place: NENEK,
    },
    {
      text: m.story_minimarket_7,
      breaks: rows(2, 5),
      picture: 2,
      who: "tala",
      tail: "right",
      place: bubble("right", 560, 285),
    },
    {
      text: m.story_minimarket_8,
      breaks: rows(2),
      picture: 2,
      who: "nenek",
      tail: "left",
      place: NENEK,
    },
  ],
};
