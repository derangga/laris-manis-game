import "./later-colors";
import { repainted } from "./bakery-jar";
import { bakeryRoom, bakerySky, bakeryTown } from "./bakery-scene";
import { closedSign, lamp } from "./closed";
import type { Drawing } from "./format";

const EVENING = { brightness: 0.62, saturation: 0.8 };

export const bakeryDuskRoom: Drawing = { ...bakeryRoom, dim: EVENING };

export const bakeryDuskTown: Drawing = { ...bakeryTown, dim: EVENING };

// The day's sky behind the glass, in the colors of dusk. The cloud stays.
export const bakeryDuskSky: Drawing = {
  ...bakerySky,
  paths: [
    {
      d: "M240 44H372V164H240Z",
      fill: {
        kind: "linear",
        from: [240, 44],
        to: [240, 164],
        stops: [
          [0, "dusk-top"],
          [0.62, "dusk-low"],
        ],
      },
    },
    ...bakerySky.paths.slice(1),
  ],
};

// The striped blind, `height` of it hanging below its top left, which is the pivot.
export const bakeryBlind = (height: number): Drawing => ({
  box: [0, 0, 918, height + 18],
  pivot: [0, 0],
  paths: [
    { d: `M0 ${height - 12}H918V${height + 8}H0Z`, fill: ["shade-awning", 0.83], blur: 5 },
    ...Array.from({ length: 18 }, (_, i) => ({
      d: `M${i * 51} 0h51v${height}h-51Z`,
      fill: i % 2 === 0 ? ("pink" as const) : ("cream" as const),
    })),
    { d: `M0 ${height - 10}H918V${height}H0Z`, fill: "pink-shade" },
  ],
});

export const bakeryLamp: Drawing = repainted(lamp, { red: "pink", "red-shade": "pink-shade" });

export const bakeryClosedSign: Drawing = repainted(closedSign, {
  "shop-string": "bake-wood-shade",
});
