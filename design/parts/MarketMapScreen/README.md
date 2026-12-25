# MarketMapScreen

World 2 as a road from the market stall to the bakery.

- `stages`, `badge`, `player`, `onPlayer`, `onStage`, `onSettings` and the road work as in MapScreen. `onBack` goes to the World 1 map.
- The bakery shows 6 stars until the player has them. After that it says "Lulus 2-4 dulu" until the boss is passed, and then it is a blue "Toko Roti" button that calls `onBakery`.
- At 2-1 the child stands lower than at the other stages, so Nenek stays visible in her stall.
- `badge` puts the Jagoan Pasar badge on the stall.
- On a small phone about 75px of the scenery is cut off on each side.
