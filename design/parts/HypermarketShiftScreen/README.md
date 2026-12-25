# HypermarketShiftScreen

The solo shift in World 5. It adds one discount to each order, sudden rushes, big items and payments with two notes to the steps of MinimarketShiftScreen.

- `items` starts with the discounted item, then one or two items at the normal price. `deal` is `half` for half price, or `free` for "buy 2, get 1 free". An order never has both.
- The screen works out the sums from `items` and `deal`. With `half` the first sum is the price divided by 2. With `free` there are two: how many pieces to pay for, then pieces times price. Each next item is added to the last answer. An order has at most 3 sums. `sum` is the one on screen, from 0.
- An item must be scanned before its first sum. `known`, `sliding`, `reading`, `onItem` and `correct` work as in MinimarketShiftScreen. Once the discount is right, the tag shows the old price crossed out and the new one, or the free pieces get a "Gratis" ribbon.
- `paid` is 50, 100, 150 or 200. 150 is a 100 and a 50, and 200 is two notes of 100. One tap takes both. Change is at most 49, so the drawer keeps its five slots.
- `kipas` and `penanak` are big items. They never have a discount. After the total they stand on the counter beside the customer, because they do not fit in the bag.
- `announce` is `soon` before a rush, `start` for the big "Serbu!", and `over` after it. While `start` is shown, stop the clock and ignore taps for 1.8 seconds. `arriving` slides the waiting customers in, and `hurry` puts RushMark beside the patience bar.
- With more than three `people`, the queue stands closer together.
- `stage` 5-4 shows the night, and `shopClock` sets the clock on the wall.
- `miss` counts wrong answers for the sum on screen. Nenek helps from the second one, with HalfBlocks, FreeGroups, MultiplyBlocks or JumpLine at the third.
- It holds no game logic, so pass the state in.
