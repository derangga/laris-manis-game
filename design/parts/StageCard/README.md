# StageCard

Opens when the player taps a stage. It shows what each star needs.

- `stage` picks the place, the text and the numbers, for Worlds 1 to 6. `stars` and `gold` are the player's best result.
- A green check marks every line the player already has.
- Place it inside the map screen, which needs `position: relative`.
- `onStart` begins the shift. `onClose` goes back to the map.
