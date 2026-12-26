// What only the flat look draws of World 2. Loaded only with import(), by the market's set.
import { duskShade, duskSky, lamp, lampGlow } from "@laris/art/closed";
import { marketCurtain, marketDuskStreet } from "@laris/art/market-closed";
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
import { marketClosedSign } from "@laris/art/market-sign";
import { regulars } from "@laris/art/regulars";
import type { Regular } from "@laris/game/customer";
import { change } from "./change/change";
import { changeDrawings } from "./change/drawings";
import { goods, market } from "./market";
import type { SetWith } from "./set";

export const drawnMarket: SetWith<keyof typeof goods, Regular | keyof typeof marketCustomers> = {
  ...market,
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
    banana: { ...goods.banana, drawing: bananas },
    fish: { ...goods.fish, drawing: fish },
    coconut: { ...goods.coconut, drawing: coconut },
    corn: { ...goods.corn, drawing: corn },
    carrot: { ...goods.carrot, drawing: carrots },
    tomato: { ...goods.tomato, drawing: tomatoes },
    chili: { ...goods.chili, drawing: chilies },
  },
  people: { ...regulars, ...marketCustomers },
  ownFaces,
  evening: {
    closedSign: marketClosedSign,
    duskShade,
    duskSky,
    duskVillage: marketDuskStreet,
    lamp,
    lampGlow,
    rollingDoor: marketCurtain,
  },
  change: { ...change, ...changeDrawings },
};
