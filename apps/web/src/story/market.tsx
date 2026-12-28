// Scene 1 of the story, "Lapak di pasar": why Nenek opens a stall at the market (docs/game-story.md).
import { m } from "../paraglide/messages.js";
import type { Story } from "./before";
// Made by design/3d/warung-look-3/scripts/storymarket.py.
import firstLarge from "./scene-market-1-large.webp";
import first from "./scene-market-1.webp";
import secondLarge from "./scene-market-2-large.webp";
import second from "./scene-market-2.webp";
import thirdLarge from "./scene-market-3-large.webp";
import third from "./scene-market-3.webp";
import eyes from "./scene-market-eyes.json";
import sheet from "./scene-market-shut.webp";
import { bubble, rows, stills } from "./stills";

const IBU = bubble("left", 70, 270);
const NENEK = bubble("right", 333, 294);

export const story: Story = {
  name: "market",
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
    { text: m.story_market_1, breaks: rows(3, 7), picture: 1, who: "customer", place: IBU },
    { text: m.story_market_2, breaks: rows(4), picture: 1, who: "customer", place: IBU },
    { text: m.story_market_3, breaks: rows(2, 5), picture: 2, who: "nenek", place: NENEK },
    {
      text: m.story_market_4,
      breaks: rows(3),
      picture: 2,
      who: "bimo",
      place: bubble("left", 123, 294),
    },
    {
      text: m.story_market_5,
      breaks: rows(3),
      picture: 2,
      who: "tala",
      tail: "right",
      place: bubble("right", 512, 294),
    },
    {
      text: m.story_market_6,
      breaks: rows(4),
      picture: 3,
      who: "nenek",
      place: bubble("right", 360, 298),
    },
  ],
};
