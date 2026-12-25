import { closedSign } from "./closed";
import type { Drawing } from "./format";
import { marketStreet } from "./market-scene";

// The market's evening. Its sky, lamp and shade are those of closed.ts.
export const marketDuskStreet: Drawing = {
  ...marketStreet,
  dim: { brightness: 0.62, saturation: 0.8 },
};

// Comes down from the top. Its bottom left is the pivot.
export const marketCurtain: Drawing = {
  box: [0, 0, 900, 204],
  pivot: [0, 204],
  paths: [
    { d: "M0 203H900V211H0Z", fill: ["shade-awning", 0.83], blur: 5 },
    {
      d: "M0 0H51V204H0ZM102 0H153V204H102ZM204 0H255V204H204ZM306 0H357V204H306ZM408 0H459V204H408ZM510 0H561V204H510ZM612 0H663V204H612ZM714 0H765V204H714ZM816 0H867V204H816Z",
      fill: "tarp",
    },
    {
      d: "M51 0H102V204H51ZM153 0H204V204H153ZM255 0H306V204H255ZM357 0H408V204H357ZM459 0H510V204H459ZM561 0H612V204H561ZM663 0H714V204H663ZM765 0H816V204H765ZM867 0H918V204H867Z",
      fill: "cream",
    },
    { d: "M0 190H900V204H0Z", fill: ["ink", 0.22] },
  ],
};

// The sign of closed.ts on the ropes of the market.
export const marketClosedSign: Drawing = {
  ...closedSign,
  paths: closedSign.paths.map((path) =>
    path.fill === "shop-string" ? { ...path, fill: "palm-trunk-shade" } : path,
  ),
};
