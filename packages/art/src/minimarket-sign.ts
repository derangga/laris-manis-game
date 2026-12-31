import "./later-colors";
import { repainted } from "./repaint";
import { closedSign } from "./closed";
import type { Drawing } from "./format";

export const minimarketClosedSign: Drawing = repainted(closedSign, {
  "shop-string": "tray-shade",
});
