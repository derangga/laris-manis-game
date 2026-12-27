// The badge screen of World 5 in the look of the village, made by
// design/3d/warung-look-3/scripts/hypermarketbadge.py. Its shut eyes are in a sheet of their own.
import type { Still } from "../ui/VillagePicture";
import eyes from "./hypermarket-eyes.json";
import sheet from "./hypermarket-shut.webp";
import src from "./hypermarket.webp";

export const HYPERMARKET_BADGE: Still = {
  src,
  eyes: { eyes, sheet, cells: eyes.length },
};
