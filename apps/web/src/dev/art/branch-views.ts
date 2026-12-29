import { branchBadge } from "@laris/art/branch-badge";
import { branchJarFront } from "@laris/art/branch-jar";
import { mouseDeer, percentMark, shell } from "@laris/art/branch-marks";
import { jarBack, jarCoins, jarPool } from "@laris/art/jar";
import bajaj from "../../world/branch/pictures/bajaj.webp";
import bakpia from "../../world/branch/pictures/bakpia.webp";
import batik from "../../world/branch/pictures/batik.webp";
import andong from "../../world/branch/pictures/gantungan-andong.webp";
import monas from "../../world/branch/pictures/gantungan-monas.webp";
import gelang from "../../world/branch/pictures/gelang.webp";
import jaket from "../../world/branch/pictures/jaket.webp";
import kain from "../../world/branch/pictures/kain.webp";
import kotak from "../../world/branch/pictures/kotak.webp";
import syal from "../../world/branch/pictures/syal.webp";
import { alone } from "./alone";
import type { ArtGroup, ArtView } from "./art-views";

const GOODS = {
  jaket,
  syal,
  bakpia,
  batik,
  gelang,
  kain,
  bajaj,
  "gantungan andong": andong,
  "gantungan monas": monas,
  kotak,
};

// A rendered picture, in the 78 x 80 box of the goods.
const goodsView = (kind: string, picture: string, width: number): ArtView => ({
  label: `${kind} ${width}`,
  width,
  height: (width * 80) / 78,
  layers: [],
  picture,
});

// Loose pieces beside three boxes on a small phone are this small.
const SMALL = new Set(["bakpia", "gantungan andong", "gantungan monas", "kotak"]);

// The souvenirs that come 10 in a box.
const BOXED = { bakpia, gelang, "gantungan andong": andong, "gantungan monas": monas };

const boxes: ReadonlyArray<ArtView> = Object.entries(BOXED).flatMap(([kind, souvenir]) =>
  // Whole, so the number on the corner is not cut off.
  [38, 62].map((width) => ({
    ...goodsView(`box of ${kind}`, kotak, width),
    souvenir,
    whole: true,
  })),
);

const jar = (coins: number) => [jarPool, jarBack, ...jarCoins.slice(0, coins), branchJarFront];

export const branch: ReadonlyArray<ArtGroup> = [
  {
    title: "Branch goods",
    background: "wood",
    views: [
      ...Object.entries(GOODS).flatMap(([kind, picture]) =>
        (SMALL.has(kind) ? [30, 54, 76] : [54, 76]).map((width) => goodsView(kind, picture, width)),
      ),
      ...boxes,
    ],
  },
  {
    title: "Branch marks",
    background: "cream",
    views: [
      ...([10, 25, 50] as const).flatMap((percent) =>
        [28, 40].map((width) =>
          alone(`${percent} percent ${width}`, [percentMark(percent)], width),
        ),
      ),
      ...[9, 16, 22, 48].map((width) => alone(`shell ${width}`, [shell], width)),
      ...[24, 72].map((width) => alone(`mouse deer ${width}`, [mouseDeer], width)),
    ],
  },
  {
    title: "Branch jar and badge",
    background: "cream",
    views: [
      ...[0, 5, 12].map((coins) => alone(`branch jar ${coins}`, jar(coins), 84)),
      alone("branch badge 164", [branchBadge], 164),
      alone("branch badge 58", [branchBadge], 58),
    ],
  },
];
