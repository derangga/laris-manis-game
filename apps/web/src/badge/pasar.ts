// The badge screen of World 2 in the look of the village, made by
// design/3d/warung-look-3/scripts/marketbadge.py. Its shut eyes are in a sheet of their own, so that
// World 1's stays as it is.
import type { Still } from "../ui/VillagePicture";
import eyes from "./pasar-eyes.json";
import large from "./pasar-large.webp";
import sheet from "./pasar-shut.webp";
import picture from "./pasar.webp";

export const PASAR_BADGE: Still = {
  picture,
  large,
  eyes: { eyes, sheet, cells: eyes.length },
};
