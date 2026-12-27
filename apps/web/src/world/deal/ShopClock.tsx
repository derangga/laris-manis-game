// The clock on the wall in 5-4 (design: HypermarketScene, lm-shop-clock).
import type { Shift } from "@laris/game/shift";
import { createMemo } from "solid-js";
import { m } from "../../paraglide/messages.js";
import { shopMinutes, shopTime } from "./clock";
import "./deal.css";

export function ShopClock(props: { shift: Shift; left: string | null }) {
  const minutes = createMemo((before?: number) => shopMinutes(props.shift, props.left, before));
  return (
    <div class="lm deal-clock" role="img" aria-label={m.shop_clock({ time: shopTime(minutes()) })}>
      {shopTime(minutes())}
    </div>
  );
}
