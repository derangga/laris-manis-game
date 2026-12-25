// Nenek's help in the bakery (game proposal: When an answer is wrong).
import type { Customer } from "@laris/game/customer";
import { m } from "../../paraglide/messages.js";
import { isHelping } from "../../shift/help";
import type { Help } from "../../shift/help";
import { changeHelp } from "../change/help";

// A plain hint in place of the blocks of added prices. #70 brings the help with multiplying.
export const breadHelp = (customer: Customer): Help | undefined =>
  customer.phase === "asking" && isHelping(customer)
    ? { kind: "hint", text: m.nenek_hint_bread() }
    : undefined;

// shortcut: from a 50 the blocks are five rows and do not fit, so the hint stays. #70 draws jumps.
export function breadChangeHelp(customer: Customer): Help | undefined {
  const help = changeHelp(customer);
  const tall = help?.kind === "count" && help.paid > 20;
  return tall ? changeHelp({ ...customer, changeMisses: 2 }) : help;
}
