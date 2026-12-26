// The badge screen of World 4 in the look of the village, made by
// design/3d/warung-look-3/scripts/minimarketbadge.py. Its shut eyes are in a sheet of their own.
import type { Still } from "../ui/VillagePicture";
import eyes from "./minimarket-eyes.json";
import sheet from "./minimarket-shut.webp";
import src from "./minimarket.webp";

export const MINIMARKET_BADGE: Still = {
  src,
  eyes: { eyes, sheet, cells: eyes.length },
};
