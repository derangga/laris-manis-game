// The sharp floor of a world: a picture of its own, in place of the ground inside the model. Made by
// design/3d/warung-look-3/scripts/grounds.py. Without it the model's ground stays.
import { pixelsPerPoint } from "@laris/renderer/look3/renderer";
import type { VillageWorld } from "../shift/view";
import baliLarge from "../world/ground/bali-ground-large.webp";
import bali from "../world/ground/bali-ground.webp";
import bakeryLarge from "../world/ground/bakery-ground-large.webp";
import bakery from "../world/ground/bakery-ground.webp";
import bandungLarge from "../world/ground/bandung-ground-large.webp";
import bandung from "../world/ground/bandung-ground.webp";
import hypermarketLarge from "../world/ground/hypermarket-ground-large.webp";
import hypermarket from "../world/ground/hypermarket-ground.webp";
import jakartaLarge from "../world/ground/jakarta-ground-large.webp";
import jakarta from "../world/ground/jakarta-ground.webp";
import marketLarge from "../world/ground/market-ground-large.webp";
import market from "../world/ground/market-ground.webp";
import minimarketLarge from "../world/ground/minimarket-ground-large.webp";
import minimarket from "../world/ground/minimarket-ground.webp";
import villageLarge from "../world/ground/village-ground-large.webp";
import village from "../world/ground/village-ground.webp";
import yogyaLarge from "../world/ground/yogya-ground-large.webp";
import yogya from "../world/ground/yogya-ground.webp";

// For a phone, and for a tablet or a computer.
const GROUNDS: Record<VillageWorld, readonly [small: string, large: string]> = {
  "1": [village, villageLarge],
  "2": [market, marketLarge],
  "3": [bakery, bakeryLarge],
  "4": [minimarket, minimarketLarge],
  "5": [hypermarket, hypermarketLarge],
  "6-1": [bandung, bandungLarge],
  "6-2": [yogya, yogyaLarge],
  "6-3": [bali, baliLarge],
  "6-4": [jakarta, jakartaLarge],
};

// The shorter side of the window is the height of the game, also while a phone is held upright.
export const groundFile = (
  world: VillageWorld,
  width: number,
  height: number,
  ratio: number,
): string => GROUNDS[world][Math.min(width, height) * pixelsPerPoint(ratio) > 1000 ? 1 : 0];

// Never rejects: undefined for a file that is missing or broken.
export async function loadGround(
  world: VillageWorld,
  fetchFile: (file: string) => Promise<ArrayBuffer>,
): Promise<ImageBitmap | undefined> {
  const file = groundFile(world, innerWidth, innerHeight, devicePixelRatio);
  try {
    const picture = new Blob([await fetchFile(file)], { type: "image/webp" });
    // As decodePictures of the model does.
    return await createImageBitmap(picture, {
      premultiplyAlpha: "premultiply",
      colorSpaceConversion: "none",
    });
  } catch {
    return undefined;
  }
}
