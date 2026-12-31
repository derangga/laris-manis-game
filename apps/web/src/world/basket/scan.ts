// What the three belts share: how an item takes a tap, and which item the scanner read last.
import type { Shift } from "@laris/game/shift";
import { createMemo } from "solid-js";

// onPress comes before onTap, for a finger only.
export function tapHandlers(
  onTap: () => void,
  onPress?: (event: Pick<PointerEvent, "preventDefault">) => void,
) {
  return {
    onPointerDown: (event: Pick<PointerEvent, "button" | "preventDefault">) => {
      if (event.button === 0) {
        onPress?.(event);
        onTap();
      }
    },
    // A keyboard or a screen reader only clicks, with no count.
    onClick: (event: Pick<MouseEvent, "detail">) => {
      if (event.detail === 0) {
        onTap();
      }
    },
  };
}

// The item scanned last, of this customer.
export function scannedLast(shift: () => Shift) {
  return createMemo(
    (before?: { index: number; seen: ReadonlyArray<boolean>; item: number | undefined }) => {
      const { index, customer } = shift();
      const same = before?.index === index ? before : undefined;
      const fresh = customer.items.findIndex((item, i) => item.revealed && !same?.seen[i]);
      return {
        index,
        seen: customer.items.map((item) => item.revealed),
        item: fresh < 0 ? same?.item : fresh,
      };
    },
  );
}
