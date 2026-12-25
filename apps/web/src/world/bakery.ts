// World 3. Loaded only with import(), so nothing here is in the first download.
import { heldNote50, uang50 } from "@laris/art/bakery-cash";
import { bakeryCustomers, takeBread } from "@laris/art/bakery-customers";
import {
  bakeryAwning,
  bakeryHang,
  bakeryPostLeft,
  bakeryPostRight,
  bakeryRoom,
  bakerySky,
  bakeryTown,
  bakeryWindow,
} from "@laris/art/bakery-scene";
import { marketCustomers, ownFaces } from "@laris/art/market-customers";
import { regulars } from "@laris/art/regulars";
import { awningShade, counter } from "@laris/art/scene";
import "@laris/game/bread";
import type { Look } from "@laris/game/customer";
import { m } from "../paraglide/messages.js";
import "../sound/bakery";
// The drawer, the coins and the voices of the market's people.
import "../sound/market";
import { bread } from "./bread/bread";
import { breadGoods } from "./bread/goods";
import { breadChangeHelp } from "./bread/help";
import { change } from "./change/change";
import type { SetWith } from "./set";

// One tile for the four: apart, they make the atlas half as high again on a sharp phone.
const room = {
  ...bakeryRoom,
  paths: [bakeryRoom, bakerySky, bakeryTown, bakeryWindow].flatMap(({ paths }) => paths),
};

export const bakery: SetWith<keyof typeof breadGoods, Look> = {
  shop: {
    back: [room],
    postLeft: bakeryPostLeft,
    postRight: bakeryPostRight,
    awningShade,
    hang: bakeryHang,
    counter,
    awning: bakeryAwning,
  },
  goods: breadGoods,
  people: { ...regulars, ...marketCustomers, ...bakeryCustomers },
  ownFaces,
  color: "pink",
  music: "bakery",
  change: {
    ...change,
    sign: (stage) => m.stage_bakery({ stage }),
    help: breadChangeHelp,
    held: { ...change.held, 50: heldNote50 },
    art: {
      hands: { ...change.art.hands, ...takeBread },
      notes: { ...change.art.notes, 50: uang50 },
    },
  },
  bread,
};
