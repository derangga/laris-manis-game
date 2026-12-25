# BakeryShiftScreen

The solo shift in World 3. It adds packing and multiplication to the market's steps for paying and giving change.

- `step` starts with `pack` when the order has `boxes`, and with `ask` when it has none. After that it follows MarketShiftScreen.
- `items` is one kind of bread, or two in the boss stage. `count` is the number of pieces and `price` is for one piece.
- The order has one sum, or three: the boxes, the loose pieces, and both together. `sum` is the one on screen, from 0. Set `correct` for a moment when it is right, before you raise `sum`.
- `miss` counts wrong answers for the sum on screen, so each sum gets all three steps of help. While packing, 3 brings Nenek.
- `trays` lists the bread that is waiting. `box` is the box a tray went into. `nextTray` is the tray Nenek points to.
- `closed` shows a full box for about a second. `packLeft` keeps the trays on screen when a customer leaves during packing.
- `name` shows the name sign of a new character. Use it only the first time they order.
- In 3-4, `served` sets the tiers of the wedding cake. On a small phone only one person waits there, so the cake has room.
- Every customer line fits on one line at 640 x 360 when its text is at most 182px wide.
- It holds no game logic, so pass the state in.
