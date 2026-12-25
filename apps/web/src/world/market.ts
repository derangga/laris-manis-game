// World 2. Loaded only with import(), so nothing here is in the first download.
import { duskShade, duskSky, lamp, lampGlow } from "@laris/art/closed";
import { marketBadge } from "@laris/art/market-badge";
import { marketClosedSign, marketCurtain, marketDuskStreet } from "@laris/art/market-closed";
import { marketCustomers, ownFaces } from "@laris/art/market-customers";
import { bananas, carrots, chilies, coconut, corn, fish, tomatoes } from "@laris/art/market-goods";
import {
  awningShade,
  counter,
  marketAwning,
  marketHang,
  marketPostLeft,
  marketPostRight,
  marketSky,
  marketStreet,
} from "@laris/art/market-scene";
import { regulars } from "@laris/art/regulars";
import type { Regular } from "@laris/game/customer";
import { m } from "../paraglide/messages.js";
import { change } from "./change/change";
import "../sound/market";
import { setTempo } from "../sound/sound";
import { marketMap } from "./market-map";
import type { SetWith } from "./set";

type Kind = "banana" | "fish" | "coconut" | "corn" | "carrot" | "tomato" | "chili";

export const market: SetWith<Kind, Regular | keyof typeof marketCustomers> = {
  shop: {
    back: [marketSky, marketStreet],
    postLeft: marketPostLeft,
    postRight: marketPostRight,
    awningShade,
    hang: marketHang,
    counter,
    awning: marketAwning,
  },
  goods: {
    banana: { drawing: bananas, name: m.item_banana },
    fish: { drawing: fish, name: m.item_fish },
    coconut: { drawing: coconut, name: m.item_coconut },
    corn: { drawing: corn, name: m.item_corn },
    carrot: { drawing: carrots, name: m.item_carrot },
    tomato: { drawing: tomatoes, name: m.item_tomato },
    chili: { drawing: chilies, name: m.item_chili },
  },
  people: { ...regulars, ...marketCustomers },
  ownFaces,
  color: "tarp",
  map: marketMap,
  rope: "palm-trunk-shade",
  evening: {
    closedSign: marketClosedSign,
    duskShade,
    duskSky,
    duskVillage: marketDuskStreet,
    lamp,
    lampGlow,
    rollingDoor: marketCurtain,
  },
  tips: { two: m.nenek_two_market, closed: m.closed_tip_market },
  badge: { art: marketBadge, title: m.badge_title_market, people: ["koki", "adik"] },
  music: "market",
  // Faster while three or more wait (docs/sound-design.md).
  pace: (count) => setTempo(count >= 3 ? 116 : 104),
  change,
};
