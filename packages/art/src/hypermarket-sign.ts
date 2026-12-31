import "./later-colors";
import { repainted } from "./repaint";
import { closedSign } from "./closed";
import type { Drawing } from "./format";

export const hypermarketClosedSign: Drawing = repainted(closedSign, {
  "shop-string": "hyper-shelf-shade",
});
