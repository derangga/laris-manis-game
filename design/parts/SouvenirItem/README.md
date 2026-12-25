# SouvenirItem

One group of souvenirs on the belt: a single item, a few loose pieces, or full boxes with loose pieces beside them.

- `price` is the price of one piece. Without it, the tag shows "?" and the item asks to be scanned. One scan is enough for a whole group.
- `percent` adds PercentMark. `shells` makes the tag `sand` with a shell.
- `solved` shows the old price small and the new price large.
- `boxed` puts every 10 pieces in a SouvenirBox, at most three.
- `wide`, `two` (one or two groups on the belt) and `loose` (a group with boxes also has loose pieces) set the size. BranchShiftScreen passes them.
- `slide` moves the item to the scanner.
