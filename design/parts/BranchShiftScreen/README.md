# BranchShiftScreen

A shift in a branch, stages 6-1 to 6-4.

- `items` are `{ kind, count, price, percent, boxed, shells, known, sliding }`. `price` is what the tag says, so it is in shells when `shells` is set. `boxed` puts every 10 pieces in a box.
- `sum` is the number of the sum on the receipt. The screen works out all sums from `items`: the discount, the new price, the price from shells, the full boxes, the loose pieces, and then the running total. An order has 3 or 4 sums.
- `correct` shows the answer of this sum as right, and the new price on the tag.
- `step`, `miss`, `typed`, `tray`, `guide`, `patience`, `timer`, `name` and the handlers work as in HypermarketShiftScreen.
- `paid` is the smallest multiple of 50 above the total, from 100 to 500. The customer holds up to five notes in a fan and says the amount, and one tap on the money takes them all.
- `puppet` adds Pak Dalang's PuppetBubble.
- In 6-4, one cloth falls for each customer in `served`. Pass `uncovered` to set it yourself.
- There are no rushes, second queues, missing prices or big items here.
