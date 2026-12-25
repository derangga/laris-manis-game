// The warung without the number panel, as ShopScene of the mockup, or another world's shop.
import type { Evening, ShopArt } from "../world/set";
import { warungShop } from "../world/warung-shop";
import { at, fill } from "./layers";
import type { Layer } from "./layers";

// `sill` is the height of the counter's top above the bottom, less 6. `closing` is the evening, whose
// drawings only the closed screen downloads.
export function shop(
  width: number,
  height: number,
  sill: number,
  closing: Evening | false,
  art: ShopArt = warungShop,
): Array<Layer> {
  const sky = height - sill;
  const view = "xMidYMax slice";
  const shutter = Math.round((height - sill - 6) * 0.3);
  const lampX = Math.round(width * 0.67);
  return [
    ...(closing
      ? [closing.duskSky, closing.duskVillage, closing.duskWindows, closing.duskFrame].flatMap(
          (drawing) => (drawing ? [fill([drawing], [0, 0, width, sky], view)] : []),
        )
      : [fill(art.back, [0, 0, width, sky], view)]),
    ...(art.flags && !closing ? [at([art.flags], 0, 4, Math.max(1, width / 612))] : []),
    ...(closing ? [at([closing.rollingDoor], 0, 30 + shutter - closing.rollingDoor.box[3])] : []),
    fill([art.postLeft], [0, 0, 30, sky], "none"),
    fill([art.postRight], [width - art.postRight.box[2], 0, art.postRight.box[2], sky], "none"),
    fill([art.awningShade], [0, 30, width, 30], "none"),
    ...Array.from({ length: Math.ceil(width / art.awning.box[2]) }, (_, i) =>
      at([art.awning], i * art.awning.box[2], 0),
    ),
    fill([art.counter], [0, height - sill - 6, width, 150], "none"),
    ...(closing
      ? [
          fill([closing.duskShade], [0, height - sill, width, sill], "none"),
          at([closing.lampGlow], lampX, 26),
          at([closing.lamp], lampX, 26),
        ]
      : []),
  ];
}
