// The art that Solid screens show through <Art>.
import { badge } from "@laris/art/badge";
import { bakeryBadge } from "@laris/art/bakery-badge";
import { bakeryClosedSign } from "@laris/art/bakery-sign";
import { branchBadge } from "@laris/art/branch-badge";
import { busTicket } from "@laris/art/bus-ticket";
import { confetti } from "@laris/art/cheer";
import { bagMissing, bagServed, closedSign } from "@laris/art/closed";
import { hypermarketBadge } from "@laris/art/hypermarket-badge";
import { hypermarketClosedSign } from "@laris/art/hypermarket-sign";
import { iconBag, tapHand } from "@laris/art/icons";
import { logo } from "@laris/art/logo";
import { marketBadge } from "@laris/art/market-badge";
import { cash } from "@laris/art/market-cash";
import { marketClosedSign } from "@laris/art/market-sign";
import { minimarketBadge } from "@laris/art/minimarket-badge";
import { minimarketClosedSign } from "@laris/art/minimarket-sign";
import * as screenIcons from "@laris/art/screen-icons";
import { star, starEmpty, starGold } from "@laris/art/stars";
import { handLayer, stageLayers } from "../../map/art";
import { sum } from "../../opening/sum";
import type { Text } from "../../opening/sum";
import { jarDrawings } from "../../result/SavingsJar";
import type { Layer } from "../../ui/layers";
import type { AwningColor } from "../../world/set";
import { alone } from "./alone";
import { branch } from "./branch-views";
import { hypermarket } from "./hypermarket-views";

export type ArtView = {
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly layers: ReadonlyArray<Layer>;
  readonly texts?: ReadonlyArray<Text>;
  // A rendered picture that fills the view, for what has no drawing.
  readonly picture?: string;
  // Laid on the picture of a box of 10, with the number, as SouvenirBox of the mockup does.
  readonly souvenir?: string;
  // A screen cuts off what reaches past its edges. A part alone shows all of it.
  readonly whole?: boolean;
};

export type ArtGroup = {
  readonly title: string;
  readonly background: "sky" | "wood" | "wall" | "cream";
  readonly views: ReadonlyArray<ArtView>;
};

const SPOTS_SHOWN = [
  { state: "played", stars: 3, gold: true },
  { state: "played", stars: 2, gold: false },
  { state: "next", stars: 0, gold: false },
  { state: "locked", stars: 0, gold: false },
] as const;

// The stages of MapScreen, with the hand on the next one.
const mapStages: ArtView = {
  label: "stages",
  width: 420,
  height: 130,
  layers: [
    ...SPOTS_SHOWN.flatMap((spot, i) => stageLayers(spot, 10 + i * 100, 10)),
    handLayer(210, 10),
  ],
};

const COLORS: ReadonlyArray<AwningColor> = ["red", "tarp", "pink", "purple", "orange", "sogan"];
const BADGES = {
  warung: badge,
  market: marketBadge,
  bakery: bakeryBadge,
  minimarket: minimarketBadge,
  hypermarket: hypermarketBadge,
  branch: branchBadge,
};
const SIGNS = {
  warung: closedSign,
  market: marketClosedSign,
  bakery: bakeryClosedSign,
  minimarket: minimarketClosedSign,
  hypermarket: hypermarketClosedSign,
};

export const artGroups: ReadonlyArray<ArtGroup> = [
  { title: "Map", background: "sky", views: [mapStages] },
  { title: "Logo", background: "sky", views: [alone("logo 400", [logo], 400)] },
  {
    title: "Stars and jars",
    background: "cream",
    views: [
      ...[100, 25].flatMap((size) => [
        alone(`star ${size}`, [star(size)], size),
        alone(`empty ${size}`, [starEmpty(size)], size),
        alone(`gold ${size}`, [starGold], size),
      ]),
      ...COLORS.flatMap((color) =>
        [0, 5, 12].map((coins) => alone(`${color} jar ${coins}`, jarDrawings(coins, color), 84)),
      ),
    ],
  },
  {
    title: "Badges",
    background: "cream",
    views: Object.entries(BADGES).flatMap(([world, drawing]) =>
      [164, 58].map((width) => alone(`${world} badge ${width}`, [drawing], width)),
    ),
  },
  {
    title: "Result and closed shop",
    background: "wall",
    views: [
      ...Object.entries(SIGNS).map(([world, drawing]) =>
        alone(`${world} closed sign`, [drawing], 92),
      ),
      alone("bag served", [bagServed], 56),
      alone("bag missing", [bagMissing], 56),
      alone("confetti", [confetti], 422),
      alone("bus ticket", [busTicket], 120),
    ],
  },
  {
    title: "Screen icons",
    background: "cream",
    views: Object.entries({ ...screenIcons, iconBag, tapHand }).map(([name, drawing]) =>
      alone(name, [drawing], 48),
    ),
  },
  {
    title: "Coins and notes",
    background: "wood",
    views: Object.entries(cash).map(([value, drawing]) => alone(`${value}`, [drawing], 80)),
  },
  {
    title: "Nenek's sum",
    background: "sky",
    views: [false, true].map((small) => ({
      label: small ? "thought bubble, small" : "thought bubble",
      width: small ? 204 : 244,
      height: small ? 87 : 95,
      whole: true,
      ...sum(0, 0, small),
    })),
  },
  ...hypermarket,
  ...branch,
];
