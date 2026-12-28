// The badge screen of World 3 in the look of the village, made by
// design/3d/warung-look-3/scripts/bakerybadge.py. Its shut eyes are in a sheet of their own.
import type { Still } from "../ui/VillagePicture";
import eyes from "./bakery-eyes.json";
import large from "./bakery-large.webp";
import sheet from "./bakery-shut.webp";
import picture from "./bakery.webp";

export const BAKERY_BADGE: Still = {
  picture,
  large,
  eyes: { eyes, sheet, cells: eyes.length },
};
