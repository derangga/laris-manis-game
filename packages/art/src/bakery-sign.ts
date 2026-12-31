import "./later-colors";
import { repainted } from "./repaint";
import { closedSign } from "./closed";
import type { Drawing } from "./format";

export const bakeryClosedSign: Drawing = repainted(closedSign, {
  "shop-string": "bake-wood-shade",
});
