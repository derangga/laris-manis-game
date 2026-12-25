// World 4. Loaded only with import(), so nothing here is in the first download.
import type { Drawing } from "@laris/art/format";
import { heldNote50, uang50 } from "@laris/art/bakery-cash";
import { bakeryCustomers, takeBread } from "@laris/art/bakery-customers";
import { marketCustomers, ownFaces } from "@laris/art/market-customers";
import { heldNote100, uang100 } from "@laris/art/minimarket-cash";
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
import "@laris/game/basket";
import type { Regular } from "@laris/game/customer";
import { m } from "../paraglide/messages.js";
// Also the drawer, the coins and the voices of the people from the earlier worlds.
import "../sound/minimarket";
import { setTempo } from "../sound/sound";
import { basket } from "./basket/basket";
import { basketGoods } from "./basket/goods";
import { breadChangeHelp } from "./bread/help";
import { change } from "./change/change";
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

export const minimarket: SetWith<
  keyof typeof basketGoods,
  | Regular
  | keyof typeof marketCustomers
  | keyof typeof bakeryCustomers
  | keyof typeof minimarketCustomers
> = {
  shop,
  shops: { "4-4": holiday },
  goods: basketGoods,
  people: { ...regulars, ...marketCustomers, ...bakeryCustomers, ...minimarketCustomers },
  ownFaces,
  color: "purple",
  music: "minimarket",
  // Faster while three or more wait (docs/sound-design.md).
  pace: (count) => setTempo(count >= 3 ? 116 : 104),
  change: {
    ...change,
    sign: (stage) => m.stage_minimarket({ stage }),
    help: breadChangeHelp,
    held: { ...change.held, 50: heldNote50, 100: heldNote100 },
    art: {
      hands: { ...change.art.hands, ...takeBread, ...takeMinimarket },
      notes: { ...change.art.notes, 50: uang50, 100: uang100 },
    },
  },
  order: basket,
};
