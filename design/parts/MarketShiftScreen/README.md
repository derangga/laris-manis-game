# MarketShiftScreen

The solo shift in World 2. It is ShiftScreen plus the steps for giving change.

- `step` follows the sale: `ask`, `give`, `pay`, `take`, `change`, `right`, `done`. `leave` is a customer whose patience ran out.
- `paid` is 10 or 20. `tray` is the list of coins and notes the player picked.
- `miss` counts wrong answers for the sum on screen. Start it at 0 again when the change begins, so each sum gets all three steps of help.
- `take` shows the money for about a second, and then the drawer opens.
- While the drawer is open, digits do nothing. If a child types one, the customer says "Pakai uang di laci, ya."
- With more than three `people` the queue closes up and the bubble moves higher, as in the boss stage.
- Every customer line fits on one line at 640 x 360 when its bubble is at most 221px wide.
- It holds no game logic, so pass the state in.
