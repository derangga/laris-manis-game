import { describe, expect, test } from "bun:test";
import { apply, DRAWER } from "@laris/game/apply";
import { totalOf } from "@laris/game/customer";
import { money } from "@laris/game/money";
import type { Money } from "@laris/game/money";
import { start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { layoutFor } from "../../shift/layout";
import { changeGuide } from "./guide";

const options = { players: "solo", timer: true, patient: false, guided: true } as const;
const layout = layoutFor(844, 390, 2);

// 2-1, the total right and the note taken.
function paid(guided = true): Shift {
  let shift = start("2-1", { ...options, guided }, 42, 0);
  const items = shift.customer.items.map((item) => ({ ...item, revealed: true }));
  shift = { ...shift, customer: { ...shift.customer, items } };
  for (const action of [
    { kind: "enterTotal", amount: totalOf(items) },
    { kind: "takeMoney" },
  ] as const) {
    const result = apply(shift, "money", action, 0);
    if (!result.ok) {
      throw new Error(result.error);
    }
    shift = result.value.shift;
  }
  return shift;
}

const at = (shift: Shift, tray: ReadonlyArray<Money>) =>
  changeGuide({ shift, tray, hud: { step: "open" } }, layout);

describe("changeGuide", () => {
  const shift = paid();

  test("goes from the drawer to the tray to Oke, and back after Hapus", () => {
    expect(at(shift, [])?.line).toBe(m.guide_drawer());
    expect(at(shift, [money(1)])?.line).toBe(m.guide_tray());
    const ok = { line: m.guide_change_ok(), at: layout.tips.ok };
    expect(at(shift, [money(1), money(1)])).toEqual(ok);
    expect(at(shift, [])?.line).toBe(m.guide_drawer());
  });

  test("does not tell which change is right", () => {
    for (const piece of DRAWER) {
      expect(at(shift, [piece])).toEqual(at(shift, [money(1)]));
      expect(at(shift, [piece, piece])).toEqual(at(shift, [money(1), money(1)]));
    }
  });

  test("is only there while the drawer of the first guided customer is open", () => {
    expect(changeGuide({ shift, tray: [], hud: { step: "take" } }, layout)).toBeNull();
    expect(at(paid(false), [])).toBeNull();
    expect(at({ ...shift, index: 1 }, [])).toBeNull();
  });

  test("gives its hand to Nenek's ring after the third wrong change", () => {
    const missed = (changeMisses: number) =>
      at({ ...shift, customer: { ...shift.customer, changeMisses } }, []);
    expect(missed(2)).not.toBeNull();
    expect(missed(3)).toBeNull();
  });
});
