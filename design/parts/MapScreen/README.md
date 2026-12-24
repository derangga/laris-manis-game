# MapScreen

World 1 as a road from the warung to the market.

- `stages` is a list of four, each with `stage`, `stars`, `gold` and `state`. `onStage` gets the tapped number.
- The road has blue dots up to the current stage and cream dots after it. The chosen child stands beside that stage.
- `player` is `bimo` or `tala`, and `bimo` when it is left out. Their face is the button left of the settings, and `onPlayer` opens ChoosePlayerScreen. Oyen is not on the map.
- The tap hand points at the stage that is `next`. It is gone when every stage has stars.
- The market gate shows 6 stars until the player has them. After that it says "Lulus 1-4 dulu" until the boss is passed. Then it is a blue button that opens World 2 through `onMarket`.
- `badge` puts the Jagoan Warung badge on the shop.
- The scenery is drawn at 844 x 390. On a small phone about 75px of it is cut off on each side, so keep important things away from the edges.
