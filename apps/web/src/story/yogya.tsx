// Scene 8 of the story in Yogyakarta, before the first shift of 6-2: Pak Dalang with his neighbors' bakpia and batik
// (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storycities.py.
import large from "./scene-yogya-1-large.webp";
import picture from "./scene-yogya-1.webp";
import eyes from "./scene-yogya-eyes.json";
import sheet from "./scene-yogya-shut.webp";
import { bubble, rows, stills } from "./stills";

export const story: Story = {
  name: "yogya",
  pictures: stills([{ picture, large }], eyes, sheet),
  lines: [
    {
      text: m.story_yogya_1,
      breaks: rows(4),
      picture: 1,
      who: "customer",
      place: bubble("left", 150, 310),
    },
    {
      text: m.story_yogya_2,
      breaks: rows(3),
      picture: 1,
      who: "nenek",
      place: bubble("right", 605, 305),
    },
  ],
};
