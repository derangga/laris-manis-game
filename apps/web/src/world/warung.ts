// World 1.
import { egg, noodles, soap, soySauce } from "@laris/art/goods";
import { regulars } from "@laris/art/regulars";
import type { Regular } from "@laris/game/customer";
import { m } from "../paraglide/messages.js";
import type { SetWith } from "./set";
import { warungShop } from "./warung-shop";

export const warung: SetWith<"egg" | "noodles" | "soap" | "soySauce", Regular> = {
  shop: warungShop,
  goods: {
    egg: { drawing: egg, name: m.item_egg },
    noodles: { drawing: noodles, name: m.item_noodles },
    soap: { drawing: soap, name: m.item_soap },
    soySauce: { drawing: soySauce, name: m.item_soy_sauce },
  },
  people: regulars,
  ownFaces: {},
  color: "red",
  music: "warung",
};
