// What Pak Dalang's puppet says under his bubble.
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { isWaiting } from "../../shift/moments";

// Its only line, on the first order of the shift, until a wrong answer.
export function puppetSays({ index, customer }: Shift): string | undefined {
  const asks = isWaiting(customer) && !customer.misses && !customer.worstMisses;
  return index === 0 && customer.regular === "dalang" && asks ? m.branch_puppet() : undefined;
}
