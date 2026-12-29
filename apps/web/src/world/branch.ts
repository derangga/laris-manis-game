// World 6, the branches, only in 3D. Loaded only with import(), so nothing here is in the first
// download.
import "@laris/game/branch";
import { notesOf } from "@laris/game/customer";
import type { Customer } from "@laris/game/customer";
import { money } from "@laris/game/money";
import type { StageId } from "@laris/game/stages";
import { m } from "../paraglide/messages.js";
// shortcut: the hypermarket's music and sounds, until World 6 has its own (#118).
import "../sound/hypermarket";
import { PICTURES } from "./branch/art";
import { branchOrder } from "./branch/branch";
import { branchGoods } from "./branch/goods";
import { breadChangeHelp } from "./bread/help";
import { change } from "./change/change";
import type { WorldSet } from "./set";

// As for the minimarket. A test has no pictures.
if ("Image" in globalThis) {
  for (const src of PICTURES) {
    new Image().src = src;
  }
}

// shortcut: a stage without a name here says Bandung. #112 adds its own.
const CITIES: Partial<Record<StageId, typeof m.stage_bandung>> = {
  "6-2": m.stage_yogya,
  "6-3": m.stage_bali,
};

export const branchChange = {
  ...change,
  sign: (stage: StageId) => (CITIES[stage] ?? m.stage_bandung)({ stage }),
  help: breadChangeHelp,
  // Up to five notes, taken with one tap.
  takeLabel: (customer: Customer) => {
    const value = money(Number(customer.payment));
    const count = notesOf(value).length;
    return count > 1 ? m.take_fan({ value, count }) : change.takeLabel(customer);
  },
};

export const branch: WorldSet = {
  goods: branchGoods,
  color: "sogan",
  music: "hypermarket",
  change: branchChange,
  order: branchOrder,
};
