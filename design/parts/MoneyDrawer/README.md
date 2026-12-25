# MoneyDrawer

The drawer that slides out of the counter when the player gives change.

- Five slots, always in this order: 1, 2, 5, 10, 20. Each slot is one button, and `onPick` receives its value.
- There is no slot for 50 or 100. Customers pay with them, but change is at most 49.
- It never runs out, and it never shows an amount.
- `hint` puts a yellow ring on one slot. Use it only for Nenek's third help.
- `width` is 400px on a small phone and 462px on a wide one. It is 88px high and stands on the bottom of the screen, in front of Oyen.
- The number panel stays visible beside it.
