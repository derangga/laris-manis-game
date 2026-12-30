// Scene 8 of the story in Jakarta, before the first shift of 6-4: the goods of all three cities under one roof
// (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storycities.py.
import large from "./scene-jakarta-1-large.webp";
import picture from "./scene-jakarta-1.webp";
import eyes from "./scene-jakarta-eyes.json";
import sheet from "./scene-jakarta-shut.webp";
import { bubble, rows, stills } from "./stills";

export const story: Story = {
  name: "jakarta",
  pictures: stills([{ picture, large }], eyes, sheet),
  lines: [
    {
      text: m.story_jakarta_1,
      breaks: rows(3, 6),
      picture: 1,
      who: "nenek",
      tail: "left",
      place: bubble("left", 80, 305),
    },
    {
      text: m.story_jakarta_2,
      breaks: rows(),
      picture: 1,
      who: "bimo",
      tail: "right",
      place: bubble("right", 615, 290),
    },
  ],
};
