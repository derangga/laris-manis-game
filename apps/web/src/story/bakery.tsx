// Scene 2 of the story, "Resep Opa Roti": why Nenek keeps the bakery (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storybakery.py.
import firstLarge from "./scene-bakery-1-large.webp";
import first from "./scene-bakery-1.webp";
import secondLarge from "./scene-bakery-2-large.webp";
import second from "./scene-bakery-2.webp";
import thirdLarge from "./scene-bakery-3-large.webp";
import third from "./scene-bakery-3.webp";
import eyes from "./scene-bakery-eyes.json";
import sheet from "./scene-bakery-shut.webp";
import { bubble, rows, stills } from "./stills";

// Opa Roti has no color of his own: his bubble is the white one of a customer.
const OPA = bubble("left", 95, 262);

export const story: Story = {
  name: "bakery",
  pictures: stills(
    [
      { picture: first, large: firstLarge },
      { picture: second, large: secondLarge },
      { picture: third, large: thirdLarge },
    ],
    eyes,
    sheet,
  ),
  lines: [
    { text: m.story_bakery_1, breaks: rows(3, 7), picture: 1, who: "customer", place: OPA },
    { text: m.story_bakery_2, breaks: rows(4), picture: 1, who: "customer", place: OPA },
    {
      text: m.story_bakery_3,
      breaks: rows(4),
      picture: 1,
      who: "nenek",
      place: bubble("right", 470, 290),
    },
    {
      text: m.story_bakery_4,
      breaks: rows(3),
      picture: 2,
      who: "customer",
      place: bubble("left", 230, 278),
    },
    {
      text: m.story_bakery_5,
      breaks: rows(3),
      picture: 2,
      who: "tala",
      tail: "right",
      place: bubble("right", 545, 276),
    },
    {
      text: m.story_bakery_6,
      breaks: rows(4),
      picture: 3,
      who: "nenek",
      place: bubble("right", 452, 292),
    },
  ],
};
