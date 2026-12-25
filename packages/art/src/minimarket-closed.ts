import "./later-colors";
import { repainted } from "./bakery-jar";
import { closedSign, lamp } from "./closed";
import type { Drawing, Path } from "./format";
import { minimarketRoom, minimarketSky, minimarketTown } from "./minimarket-scene";

const EVENING = { brightness: 0.62, saturation: 0.8 };

export const minimarketDuskRoom: Drawing = { ...minimarketRoom, dim: EVENING };

export const minimarketDuskTown: Drawing = { ...minimarketTown, dim: EVENING };

// The day's sky behind the glass, in the colors of dusk. The cloud stays.
export const minimarketDuskSky: Drawing = {
  ...minimarketSky,
  paths: [
    {
      d: "M240 44H372V186H240Z",
      fill: {
        kind: "linear",
        from: [240, 44],
        to: [240, 186],
        stops: [
          [0, "dusk-top"],
          [0.62, "dusk-low"],
        ],
      },
    },
    ...minimarketSky.paths.slice(1),
  ],
};

// The grey shutter, `height` of it hanging below its top left, which is the pivot. It is the
// bottom of a door 204 high, so its purple edge is always at the end. A tall window shows more of
// it, so there are as many slats above as the height needs.
export const minimarketShutter = (height: number): Drawing => {
  const bar = (top: number, size: number, fill: Path["fill"]): ReadonlyArray<Path> => {
    const from = Math.max(0, top + height - 204);
    const to = top + size + height - 204;
    return to > from ? [{ d: `M0 ${from}H918V${to}H0Z`, fill }] : [];
  };
  const slats = Array.from({ length: Math.ceil(height / 17) + 1 }, (_, i) => (11 - i) * 17);
  return {
    box: [0, 0, 918, height + 18],
    pivot: [0, 0],
    paths: [
      { d: `M0 ${height - 12}H918V${height + 8}H0Z`, fill: ["shade-awning", 0.83], blur: 5 },
      ...slats
        .toReversed()
        .flatMap((top) => [
          ...bar(top, 15, "mini-shelf-shade"),
          ...bar(top + 13, 3, ["fish-shade", 0.5]),
        ]),
      ...bar(192, 12, "purple-shade"),
      ...bar(186, 6, "purple"),
    ],
  };
};

export const minimarketLamp: Drawing = repainted(lamp, {
  red: "purple",
  "red-shade": "purple-shade",
});

export const minimarketClosedSign: Drawing = repainted(closedSign, {
  "shop-string": "tray-shade",
});
