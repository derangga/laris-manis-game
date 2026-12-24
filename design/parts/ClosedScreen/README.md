# ClosedScreen

The end of a shift with too few customers. Nenek closes for the day.

- The title is always "Besok kita coba lagi!". Never write "gagal".
- `stage` picks the world, as in ResultScreen.
- One bag for each customer needed to pass. `served` of them are full, and the rest are dashed. `min` is the number needed.
- Nenek still smiles, and gives one tip for the next try.
- `onRetry` starts again at once. `onMap` goes to the map. After two fails in a row, `onRetry` opens HelpDialog first.
- In World 6 it comes at once, without ProfitReportScreen.
