# MinimarketShiftScreen

The solo shift in World 4. It adds scanning, orders that multiply and then add, two queues and the price shelf to the market's steps for paying and giving change.

- `items` is one bundle, then one or two single items. The first sum is the bundle, and each next sum adds one item to the last answer. `sum` is the one on screen, from 0. Set `correct` for a moment when it is right, before you raise `sum`.
- `known: false` means the item still waits on the belt. The receipt then shows "?", and Oke stays off until the item of the current sum is scanned. `onItem` receives the item that was tapped, `sliding` moves it to the scanner, and `reading` is what the scanner shows.
- `missing` with `scanned` means the scanner found no price. The tag gets a magnifier, and a tap opens the shelf. `shelf` holds `item`, `goods` and the number of `wrong` taps.
- `step` is `ask`, `give`, `pay`, `take`, `change`, `right`, `done` or `leave`, as in MarketShiftScreen. `choose` is new: the front customers of both queues stand at the counter, and `onQueue` receives 0 or 1.
- `candidates` are the two people to choose from. `other` is the front of the other queue: `look`, `patience`, `behind` for the person behind them, and `leaving` when their patience runs out.
- `paid` is 20, 50 or 100. There is one note in every sale, and the largest change is 49.
- `miss` counts wrong answers for the sum on screen, so each sum gets all three steps of help.
- `stage` 4-4 shows the evening, the flags and the sign. On a small phone the speech bubble often covers the sign.
- The customer names only the bundle, such as "Siap! Beli 2 susu!". Every line fits on one line at 640 x 360 when its text is at most 174px wide.
- It holds no game logic, so pass the state in.
