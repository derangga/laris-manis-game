// What the drawer, Hapus, Oke and the number keys do to the tray. The rules see it only at Oke.
import { MOST_PIECES } from "@laris/game/apply";
import type { Money } from "@laris/game/money";
import type { PadKey } from "../../ui/NumberPad";

export type Tray = ReadonlyArray<Money>;

export const picked = (tray: Tray, piece: Money): Tray =>
  tray.length < MOST_PIECES ? [...tray, piece] : tray;

// `told`: a digit was typed, so the customer points at the drawer.
export function keyed(tray: Tray, key: PadKey) {
  if (key === "ok") {
    return { kind: tray.length > 0 ? "give" : "none" } as const;
  }
  if (key === "del") {
    return { kind: "tray", tray: tray.slice(0, -1), told: false } as const;
  }
  return { kind: "tray", tray, told: true } as const;
}

const sum = (all: ReadonlyArray<number>) => all.reduce((a, b) => a + b, 0);

// Where each piece lies in a tray `width` wide, in the order of the taps. A full tray overlaps
// them. The numbers are the mockup's: ChangeTray in design/bundle.js.
export function spread(tray: Tray, width: number) {
  const room = width - 18;
  const widths = (size: number) =>
    tray.map((piece) => (piece >= 10 ? Math.round(size * 1.75) : size));
  let size = 40;
  let gap = 6;
  let sizes = widths(size);
  if (sum(sizes) + gap * (sizes.length - 1) > room) {
    size = 34;
    sizes = widths(size);
    gap = Math.min(4, (room - sum(sizes)) / Math.max(1, sizes.length - 1));
  }
  let x = 6;
  return tray.map((piece, i) => {
    const wide = sizes[i] ?? size;
    const at = { piece, x, y: piece >= 10 ? 24 - size / 2 : (48 - size) / 2 - 1, width: wide };
    x += wide + gap;
    return at;
  });
}
