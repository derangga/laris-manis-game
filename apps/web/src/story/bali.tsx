// Scene 8 of the story in Bali, before the first shift of 6-3: Bli Selancar with his neighbor's bracelets
// (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storycities.py.
import large from "./scene-bali-1-large.webp";
import picture from "./scene-bali-1.webp";
import eyes from "./scene-bali-eyes.json";
import sheet from "./scene-bali-shut.webp";
import { bubble, rows, stills } from "./stills";

export const story: Story = {
  name: "bali",
  pictures: stills([{ picture, large }], eyes, sheet),
  lines: [
    {
      text: m.story_bali_1,
      breaks: rows(5),
      picture: 1,
      who: "customer",
      place: bubble("left", 150, 305),
    },
    {
      text: m.story_bali_2,
      breaks: rows(2),
      picture: 1,
      who: "nenek",
      place: bubble("right", 605, 305),
    },
  ],
};
