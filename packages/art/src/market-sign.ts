// The market's "Tutup" sign, apart from the rest of its evening: the 3D look shows it too.
import { closedSign } from "./closed";
import type { Drawing } from "./format";

// The sign of closed.ts on the ropes of the market.
export const marketClosedSign: Drawing = {
  ...closedSign,
  paths: closedSign.paths.map((path) =>
    path.fill === "shop-string" ? { ...path, fill: "palm-trunk-shade" } : path,
  ),
};
