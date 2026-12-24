// The warung without the number panel, as ShopScene of the mockup.
import {
  duskShade,
  duskSky,
  duskVillage,
  duskWindows,
  lamp,
  lampGlow,
  rollingDoor,
} from "@laris/art/closed";
import { awning, awningShade, backdrop, counter, postLeft, postRight } from "@laris/art/scene";
import { at, fill, type Layer } from "./layers";

// `sill` is the height of the counter's top above the bottom, less 6. `closing` is the evening.
export function shop(width: number, height: number, sill: number, closing: boolean): Layer[] {
  const sky = height - sill;
  const view = "xMidYMax slice";
  const shutter = Math.round((height - sill - 6) * 0.3);
  const lampX = Math.round(width * 0.67);
  return [
    ...(closing
      ? [duskSky, duskVillage, duskWindows].map((drawing) =>
          fill([drawing], [0, 0, width, sky], view),
        )
      : [fill([backdrop], [0, 0, width, sky], view)]),
    ...(closing ? [at([rollingDoor], 0, 30 + shutter - 213)] : []),
    fill([postLeft], [0, 0, 30, sky], "none"),
    fill([postRight], [width - 26, 0, 26, sky], "none"),
    fill([awningShade], [0, 30, width, 30], "none"),
    at([awning], 0, 0),
    ...(width > 612 ? [at([awning], 612, 0)] : []),
    fill([counter], [0, height - sill - 6, width, 150], "none"),
    ...(closing
      ? [
          fill([duskShade], [0, height - sill, width, sill], "none"),
          at([lampGlow], lampX, 26),
          at([lamp], lampX, 26),
        ]
      : []),
  ];
}
