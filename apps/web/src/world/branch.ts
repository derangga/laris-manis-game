// World 6, the branches, only in 3D. Loaded only with import(), so nothing here is in the first
// download.
import { branchBadge } from "@laris/art/branch-badge";
import { minimarketClosedSign } from "@laris/art/minimarket-sign";
import "@laris/game/branch";
import { notesOf } from "@laris/game/customer";
import type { Customer } from "@laris/game/customer";
import { money } from "@laris/game/money";
import type { StageId } from "@laris/game/stages";
import { BRANCH_BADGE } from "../badge/branch";
import { m } from "../paraglide/messages.js";
import "../sound/branch";
import { setTempo } from "../sound/sound";
import { preloadSharp } from "../ui/sharp";
import { branchMap } from "./branch-map";
import { PICTURES } from "./branch/art";
import { branchOrder } from "./branch/branch";
import { branchGoods } from "./branch/goods";
import { ProfitBubble, ProfitReport } from "./branch/ProfitReport";
import { profit } from "./branch/report";
import { breadChangeHelp } from "./bread/help";
import { change } from "./change/change";
import type { WorldSet } from "./set";

// As for the minimarket. A test has no pictures.
if ("Image" in globalThis) {
  for (const src of PICTURES) {
    new Image().src = src;
  }
  preloadSharp(BRANCH_BADGE);
}

// Bandung for 6-1.
const CITIES: Partial<Record<StageId, typeof m.stage_bandung>> = {
  "6-2": m.stage_yogya,
  "6-3": m.stage_bali,
  "6-4": m.stage_jakarta,
};

// Nenek's tip for each city, after 2 stars and after a failed shift. Bandung: the first one.
const TIPS: Partial<Record<StageId, typeof m.tip_percent>> = {
  "6-2": m.tip_boxes,
  "6-3": m.tip_shells,
  "6-4": m.tip_all,
};
const tip = (stage: StageId) => (TIPS[stage] ?? m.tip_percent)();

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
  // The jar's lid takes it, which makes the jar of @laris/art/branch-jar.
  color: "sogan",
  map: branchMap,
  scenes: {
    map: () => import("../story/branches"),
    "6-1": () => import("../story/bandung"),
    "6-2": () => import("../story/yogya"),
    "6-3": () => import("../story/bali"),
    "6-4": () => import("../story/jakarta"),
    end: () => import("../story/ending"),
  },
  rope: "tray-shade",
  // The mockup hangs it on the same gray strings as the minimarket's.
  closedSign: minimarketClosedSign,
  tips: { two: tip, closed: tip },
  badge: {
    art: branchBadge,
    title: m.badge_title_branch,
    // Only for a drawn screen, which this world has not.
    people: ["syal", "selancar"],
    village: BRANCH_BADGE,
  },
  music: "bandung",
  tracks: { "6-2": "yogya", "6-3": "bali", "6-4": "jakarta" },
  // Faster while three or more wait (docs/sound-design.md).
  pace: (count) => setTempo(count >= 3 ? 112 : 100),
  change: branchChange,
  order: branchOrder,
  report: { ...profit, View: ProfitReport, Bubble: ProfitBubble },
};
