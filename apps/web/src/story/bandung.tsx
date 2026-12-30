// Scene 8 of the story in Bandung, before the first shift of 6-1: Teh Syal and her neighbor's scarves
// (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storycities.py.
import large from "./scene-bandung-1-large.webp";
import picture from "./scene-bandung-1.webp";
import eyes from "./scene-bandung-eyes.json";
import sheet from "./scene-bandung-shut.webp";
import { bubble, rows, stills } from "./stills";

export const story: Story = {
  name: "bandung",
  pictures: stills([{ picture, large }], eyes, sheet),
  lines: [
    {
      text: m.story_bandung_1,
      breaks: rows(3),
      picture: 1,
      who: "customer",
      place: bubble("left", 150, 305),
    },
    {
      text: m.story_bandung_2,
      breaks: rows(3),
      picture: 1,
      who: "nenek",
      place: bubble("right", 605, 305),
    },
  ],
};
