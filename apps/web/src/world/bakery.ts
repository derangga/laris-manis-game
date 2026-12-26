// World 3. Loaded only with import(), so nothing here is in the first download.
import { heldNote50, uang50 } from "@laris/art/bakery-cash";
import { bakeryBadge } from "@laris/art/bakery-badge";
import * as dusk from "@laris/art/bakery-closed";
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
import { duskShade, lampGlow } from "@laris/art/closed";
import { marketCustomers, ownFaces } from "@laris/art/market-customers";
import { regulars } from "@laris/art/regulars";
import { awningShade, counter } from "@laris/art/scene";
import "@laris/game/bread";
import type { Regular } from "@laris/game/customer";
import { m } from "../paraglide/messages.js";
import "../sound/bakery";
// The drawer, the coins and the voices of the market's people.
import "../sound/market";
import { setTempo } from "../sound/sound";
import { bakeryMap } from "./bakery-map";
import { bread, wedding } from "./bread/bread";
import { breadGoods } from "./bread/goods";
import { breadChangeHelp } from "./bread/help";
import { change } from "./change/change";
import { changeDrawings } from "./change/drawings";
import type { SetWith } from "./set";

// One tile for the four: apart, they make the atlas half as high again on a sharp phone.
const room = {
  ...bakeryRoom,
  paths: [bakeryRoom, bakerySky, bakeryTown, bakeryWindow].flatMap(({ paths }) => paths),
};

// Longer than any window is tall. The 18 puts its hem where a shutter's hem would be.
const blind = { ...dusk.bakeryBlind(300), box: [0, 18, 918, 300] as const };

export const bakery: SetWith<
  keyof typeof breadGoods,
  Regular | keyof typeof marketCustomers | keyof typeof bakeryCustomers
> = {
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
  map: bakeryMap,
  rope: "bake-wood-shade",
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
  tips: { two: m.nenek_two_bakery, closed: m.closed_tip_bakery },
  badge: { art: bakeryBadge, title: m.badge_title_bakery, people: ["pos", "guru"] },
  music: "bakery",
  // Faster while three or more wait (docs/sound-design.md).
  pace: (count) => setTempo(count >= 3 ? 108 : 96),
  change: {
    ...change,
    sign: (stage) => m.stage_bakery({ stage }),
    help: breadChangeHelp,
    held: { ...changeDrawings.held, 50: heldNote50 },
    art: {
      hands: { ...changeDrawings.art.hands, ...takeBread },
      notes: { ...changeDrawings.art.notes, 50: uang50 },
    },
  },
  order: bread,
  wedding,
};
