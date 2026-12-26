// The badge screen of World 3 in the look of the village, made by
// design/3d/warung-look-3/scripts/bakerybadge.py. Its shut eyes are in a sheet of their own.
import type { Still } from "../ui/VillagePicture";
import eyes from "./bakery-eyes.json";
import sheet from "./bakery-shut.webp";
import src from "./bakery.webp";

export const BAKERY_BADGE: Still = {
  src,
  eyes: { eyes, sheet, cells: eyes.length },
};
