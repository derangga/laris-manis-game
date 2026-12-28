// Scene 3 of the story, "Pesanan pengantin": the order before the first shift of 3-4 (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storywedding.py.
import firstLarge from "./scene-wedding-1-large.webp";
import first from "./scene-wedding-1.webp";
import secondLarge from "./scene-wedding-2-large.webp";
import second from "./scene-wedding-2.webp";
import eyes from "./scene-wedding-eyes.json";
import sheet from "./scene-wedding-shut.webp";
import { bubble, rows, stills } from "./stills";

const BIMO = bubble("left", 165, 290);

export const story: Story = {
  name: "wedding",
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
      text: m.story_wedding_1,
      breaks: rows(4),
      picture: 1,
      who: "customer",
      place: bubble("left", 75, 268),
    },
    {
      text: m.story_wedding_2,
      breaks: rows(2),
      picture: 1,
      who: "nenek",
      place: bubble("right", 470, 312),
    },
    { text: m.story_wedding_3, breaks: rows(4), picture: 2, who: "bimo", place: BIMO },
    {
      text: m.story_wedding_4,
      breaks: rows(5),
      picture: 2,
      who: "tala",
      tail: "right",
      place: bubble("right", 500, 290),
    },
    { text: m.story_wedding_5, breaks: rows(), picture: 2, who: "bimo", place: BIMO },
  ],
};
