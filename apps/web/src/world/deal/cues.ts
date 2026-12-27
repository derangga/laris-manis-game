// What World 5 says of its rush, and the sounds that no tap makes. ShiftScreen plays the sounds with
// its own cues, on the game clock: a pause holds them, and nothing is heard twice.
import { isBig } from "@laris/game/deals";
import { rushOf } from "@laris/game/rush";
import type { Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import type { EffectId } from "../../sound/effects";
import type { Cue } from "../../shift/moments";

// After the sound of the right answer.
const AFTER_MS = 200;
// The big item moves from the belt's end to the counter as long as a box does (village/things.ts).
export const LAND_MS = 450;

// What the shop speaker says now, or nothing.
export function announced(shift: Shift): string {
  const state = rushOf(shift);
  if (state === "soon") {
    return m.rush_soon();
  }
  if (state === "starting") {
    return m.rush_start();
  }
  // Until the first scan of the one after the rush, so it needs no clock of its own.
  const { rush }: Stage = STAGES[shift.stage];
  const { phase, items } = shift.customer;
  const calm = state === "over" && rush && shift.index === rush.to + 1 && phase === "asking";
  return calm && !items.some((item) => item.revealed) ? m.rush_over() : "";
}

export function dealCues(before: Shift, after: Shift, now: number): ReadonlyArray<Cue> {
  const cues: Array<Cue> = [];
  const cue = (id: EffectId, delay = 0) => cues.push({ id, at: now + delay });
  const rush = rushOf(after);
  if (rush !== rushOf(before)) {
    if (rush === "soon" || rush === "over") {
      cue("speaker", AFTER_MS);
    }
    if (rush === "starting") {
      cue("rush");
    }
  }
  if (before.index !== after.index) {
    return cues;
  }
  const { items, line, phase } = after.customer;
  if (items[0]?.deal === "free" && before.customer.line === 0 && line > 0) {
    cue("free", AFTER_MS);
  }
  if (
    before.customer.phase === "asking" &&
    phase === "paying" &&
    items.some(({ kind }) => isBig(kind))
  ) {
    cue("heavy", LAND_MS);
  }
  return cues;
}
