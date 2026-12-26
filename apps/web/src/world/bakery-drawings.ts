// What only the flat look draws of World 3. Loaded only with import(), by the bakery's set.
import { heldNote50, uang50 } from "@laris/art/bakery-cash";
import * as dusk from "@laris/art/bakery-closed";
import { bakeryCustomers, takeBread } from "@laris/art/bakery-customers";
import { giftBox } from "@laris/art/bakery-packing";
import {
  bakeryAwning,
  bakeryGarland,
  bakeryHang,
  bakeryPostLeft,
  bakeryPostRight,
  bakeryRoom,
  bakerySky,
  bakeryTown,
  bakeryWindow,
} from "@laris/art/bakery-scene";
import { duskShade, lampGlow } from "@laris/art/closed";
import { marketCustomers, ownFaces } from "@laris/art/market-customers";
import { regulars } from "@laris/art/regulars";
import { awningShade, counter } from "@laris/art/scene";
import type { Regular } from "@laris/game/customer";
import { bakery, bakeryChange } from "./bakery";
import { bread, wedding } from "./bread/bread";
import { drawnBreadGoods } from "./bread/drawn-goods";
import { FlatTiers, flatBreadArt } from "./bread/flat-art";
import { changeDrawings } from "./change/drawings";
import type { SetWith } from "./set";

// One tile for the four: apart, they make the atlas half as high again on a sharp phone.
const room = {
  ...bakeryRoom,
  paths: [bakeryRoom, bakerySky, bakeryTown, bakeryWindow].flatMap(({ paths }) => paths),
};

// Longer than any window is tall. The 18 puts its hem where a shutter's hem would be.
const blind = { ...dusk.bakeryBlind(300), box: [0, 18, 918, 300] as const };

export const drawnBakery: SetWith<
  keyof typeof drawnBreadGoods,
  Regular | keyof typeof marketCustomers | keyof typeof bakeryCustomers
> = {
  ...bakery,
  shop: {
    back: [room],
    postLeft: bakeryPostLeft,
    postRight: bakeryPostRight,
    awningShade,
    hang: bakeryHang,
    counter,
    awning: bakeryAwning,
  },
  goods: drawnBreadGoods,
  people: { ...regulars, ...marketCustomers, ...bakeryCustomers },
  ownFaces,
  evening: {
    closedSign: dusk.bakeryClosedSign,
    duskShade,
    duskSky: dusk.bakeryDuskRoom,
    duskVillage: dusk.bakeryDuskSky,
    duskWindows: dusk.bakeryDuskTown,
    duskFrame: bakeryWindow,
    lamp: dusk.bakeryLamp,
    lampGlow,
    rollingDoor: blind,
  },
  change: {
    ...bakeryChange,
    held: { ...changeDrawings.held, 50: heldNote50 },
    art: {
      hands: { ...changeDrawings.art.hands, ...takeBread },
      notes: { ...changeDrawings.art.notes, 50: uang50 },
    },
  },
  order: { ...bread, art: flatBreadArt, gift: giftBox },
  wedding: (stage) => {
    const own = wedding(stage);
    return own && { ...own, Tiers: FlatTiers, garland: bakeryGarland };
  },
};
