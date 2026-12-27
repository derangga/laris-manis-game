// Apart from the dusk drawings: both looks show the sign.
import "./later-colors";
import { repainted } from "./bakery-jar";
import { closedSign } from "./closed";
import type { Drawing } from "./format";

export const hypermarketClosedSign: Drawing = repainted(closedSign, {
  "shop-string": "hyper-shelf-shade",
});
