// Scene 7 of the story, "Ayo berangkat": why Nenek opens branches, to take her neighbors' goods to other cities
// (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storybranches.py.
import firstLarge from "./scene-branches-1-large.webp";
import first from "./scene-branches-1.webp";
import secondLarge from "./scene-branches-2-large.webp";
import second from "./scene-branches-2.webp";
import eyes from "./scene-branches-eyes.json";
import sheet from "./scene-branches-shut.webp";
import { bubble, rows, stills } from "./stills";

export const story: Story = {
  name: "branches",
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
      text: m.story_branches_1,
      breaks: rows(2),
      picture: 1,
      who: "customer",
      place: bubble("left", 70, 318),
    },
    {
      text: m.story_branches_2,
      breaks: rows(),
      picture: 1,
      who: "customer",
      place: bubble("left", 300, 318),
    },
    {
      text: m.story_branches_3,
      breaks: rows(3, 7),
      picture: 1,
      who: "nenek",
      place: bubble("right", 620, 297),
    },
    {
      text: m.story_branches_4,
      breaks: rows(3),
      picture: 2,
      who: "tala",
      place: bubble("left", 130, 292),
    },
    {
      text: m.story_branches_5,
      breaks: rows(2),
      picture: 2,
      who: "bimo",
      tail: "right",
      place: bubble("right", 605, 292),
    },
  ],
};
