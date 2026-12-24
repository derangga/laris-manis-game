# ResultScreen

The end of a passed shift, with 1, 2 or 3 stars and the gold star.

- `stars` sets the title: "Lulus!", "Target tercapai!" or "Laris manis!". Nenek says "Laris manis!" only for 3 stars.
- With 3 stars she cheers and there is confetti. With 1 or 2 she smiles and says what to do next time.
- `stage` picks the world: "2-1" shows the market, "3-1" the bakery, "4-1" the minimarket, "5-1" the hypermarket and "6-1" to "6-4" the four branches, each with its own jar and tip.
- `served`, `target` and `recounts` fill the two lines. `recounts` is how many sums were wrong on the first try. From World 2 that is totals and change together. In Worlds 3 to 6, all sums in one order count as one total. `saved` is the stars in the jar.
- Stage 4-4 keeps its evening and flags, and stage 5-4 its night and colored bulbs. Scanning and looking up a price never count as a recount.
- In World 6 it comes after ProfitReportScreen, and the report never counts as a recount.
- `onContinue` goes to the map. `onRetry` starts the same stage again.
- The stars pop in one after another. With reduced motion they are simply there.
