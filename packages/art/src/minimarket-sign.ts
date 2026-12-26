// Apart from the dusk drawings: both looks show the sign.
import "./later-colors";
import { repainted } from "./bakery-jar";
import { closedSign } from "./closed";
import type { Drawing } from "./format";

export const minimarketClosedSign: Drawing = repainted(closedSign, {
  "shop-string": "tray-shade",
});
