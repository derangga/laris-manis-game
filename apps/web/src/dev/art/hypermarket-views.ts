import { halfMark, rushMark, speaker } from "@laris/art/hypermarket-marks";
import bola from "../../world/deal/pictures/bola.webp";
import buku from "../../world/deal/pictures/buku.webp";
import kaus from "../../world/deal/pictures/kaus.webp";
import kauskaki from "../../world/deal/pictures/kauskaki.webp";
import kipas from "../../world/deal/pictures/kipas.webp";
import payung from "../../world/deal/pictures/payung.webp";
import penanak from "../../world/deal/pictures/penanak.webp";
import tas from "../../world/deal/pictures/tas.webp";
import { alone } from "./alone";
import type { ArtGroup, ArtView } from "./art-views";

const GOODS = { kauskaki, buku, kaus, bola, payung, tas, kipas, penanak };

// A rendered picture, in the 78 x 80 box of the goods.
const goodsView = (kind: string, picture: string, width: number): ArtView => ({
  label: `${kind} ${width}`,
  width,
  height: (width * 80) / 78,
  layers: [],
  picture,
});

export const hypermarket: ReadonlyArray<ArtGroup> = [
  {
    title: "Hypermarket goods",
    background: "wood",
    views: Object.entries(GOODS).flatMap(([kind, picture]) =>
      [54, 76].map((width) => goodsView(kind, picture, width)),
    ),
  },
  {
    title: "Hypermarket marks",
    background: "cream",
    views: [
      alone("half mark 28", [halfMark], 28),
      alone("speaker 26", [speaker], 26),
      alone("speaker 46", [speaker], 46),
      alone("rush mark 26", [rushMark], 26),
    ],
  },
];
