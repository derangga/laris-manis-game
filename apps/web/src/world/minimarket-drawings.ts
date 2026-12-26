// What only the flat look draws of World 4. Loaded only with import(), by the minimarket's set.
import { heldNote50, uang50 } from "@laris/art/bakery-cash";
import { bakeryCustomers, takeBread } from "@laris/art/bakery-customers";
import { duskShade, lampGlow } from "@laris/art/closed";
import type { Drawing } from "@laris/art/format";
import { marketCustomers, ownFaces } from "@laris/art/market-customers";
import { conveyorBelt } from "@laris/art/minimarket-belt";
import { heldNote100, uang100 } from "@laris/art/minimarket-cash";
import * as dusk from "@laris/art/minimarket-closed";
import { minimarketCustomers, takeMinimarket } from "@laris/art/minimarket-customers";
import {
  minimarketAwning,
  minimarketDoor,
  minimarketDoorEvening,
  minimarketFlags,
  minimarketGlow,
  minimarketHang,
  minimarketPostLeft,
  minimarketPostRight,
  minimarketRoom,
  minimarketSign,
  minimarketSky,
  minimarketTown,
} from "@laris/art/minimarket-scene";
import { regulars } from "@laris/art/regulars";
import { awningShade, counter } from "@laris/art/scene";
import type { Regular } from "@laris/game/customer";
import { basket } from "./basket/basket";
import { scannerAt } from "./basket/belt";
import { drawnBasketGoods } from "./basket/drawn-goods";
import { flatBasketArt } from "./basket/flat-art";
import { changeDrawings } from "./change/drawings";
import { minimarket, minimarketChange } from "./minimarket";
import type { SetWith } from "./set";

// The room and what stands in its door in one tile, as in the bakery.
const roomWith = (...drawings: ReadonlyArray<Drawing>) => ({
  ...minimarketRoom,
  paths: [minimarketRoom, ...drawings].flatMap(({ paths }) => paths),
});

const shop = {
  back: [roomWith(minimarketSky, minimarketTown, minimarketDoor)],
  postLeft: minimarketPostLeft,
  postRight: minimarketPostRight,
  awningShade,
  hang: minimarketHang,
  counter,
  awning: minimarketAwning,
};
// The evening before the holiday, for the boss stage.
const holiday = {
  ...shop,
  back: [roomWith(minimarketDoorEvening, minimarketSign, minimarketGlow)],
  flags: minimarketFlags,
};

// Longer than any window is tall, with its hem where a shutter's hem would be.
const shutter = { ...dusk.minimarketShutter(300), box: [0, 8, 918, 300] as const };

export const drawnMinimarket: SetWith<
  keyof typeof drawnBasketGoods,
  | Regular
  | keyof typeof marketCustomers
  | keyof typeof bakeryCustomers
  | keyof typeof minimarketCustomers
> = {
  ...minimarket,
  shop,
  shops: { "4-4": holiday },
  // Without the sign, which the board would cut in half.
  endShops: {
    "4-4": { ...holiday, back: [roomWith(minimarketDoorEvening, minimarketGlow)] },
  },
  goods: drawnBasketGoods,
  people: { ...regulars, ...marketCustomers, ...bakeryCustomers, ...minimarketCustomers },
  ownFaces,
  evening: {
    closedSign: dusk.minimarketClosedSign,
    duskShade,
    duskSky: dusk.minimarketDuskRoom,
    duskVillage: dusk.minimarketDuskSky,
    duskWindows: dusk.minimarketDuskTown,
    duskFrame: minimarketDoor,
    lamp: dusk.minimarketLamp,
    lampGlow,
    rollingDoor: shutter,
  },
  change: {
    ...minimarketChange,
    held: { ...changeDrawings.held, 50: heldNote50, 100: heldNote100 },
    art: {
      hands: { ...changeDrawings.art.hands, ...takeBread, ...takeMinimarket },
      notes: { ...changeDrawings.art.notes, 50: uang50, 100: uang100 },
    },
  },
  order: {
    ...basket,
    art: flatBasketArt,
    belt: {
      // As wide as the widest one: a narrow screen cuts it off at the left.
      drawing: conveyorBelt(scannerAt(true).end),
      end: ({ wide }) => scannerAt(wide).end,
    },
  },
};
