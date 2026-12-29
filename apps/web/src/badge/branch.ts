// The badge screen of World 6 in the look of the village, made by
// design/3d/warung-look-3/scripts/branchbadge.py. Its shut eyes are in a sheet of their own.
import type { Still } from "../ui/VillagePicture";
import eyes from "./branch-eyes.json";
import large from "./branch-large.webp";
import sheet from "./branch-shut.webp";
import picture from "./branch.webp";

export const BRANCH_BADGE: Still = {
  picture,
  large,
  eyes: { eyes, sheet, cells: eyes.length },
};
