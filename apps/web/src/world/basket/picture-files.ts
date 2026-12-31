// The pictures of the goods and the belt, rendered in Blender at twice their size on the page.
import apel from "./pictures/apel.webp";
import belt from "./pictures/belt.webp";
import beras from "./pictures/beras.webp";
import biskuit from "./pictures/biskuit.webp";
import deterjen from "./pictures/deterjen.webp";
import minyak from "./pictures/minyak.webp";
import sampo from "./pictures/sampo.webp";
import scannerIdle from "./pictures/scanner-idle.webp";
import scannerNone from "./pictures/scanner-none.webp";
import scannerRight from "./pictures/scanner-right.webp";
import susu from "./pictures/susu.webp";
import tisu from "./pictures/tisu.webp";
import wrap from "./pictures/wrap.webp";
import type { basketGoods } from "./goods";

export const goodsPictures: Record<keyof typeof basketGoods, string> = {
  apel,
  susu,
  biskuit,
  tisu,
  sampo,
  deterjen,
  minyak,
  beras,
};
export const scannerPictures = { right: scannerRight, none: scannerNone, idle: scannerIdle };
export { belt, wrap };
