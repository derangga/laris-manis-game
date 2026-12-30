# BranchMapScreen

World 6 as a road from the bus station through four cities, and home to the first warung.

- `stages`, `badge`, `player`, `onPlayer`, `onStage`, `onSettings` and the road work as in MapScreen. `onBack` goes to the World 5 map.
- Each stage has the name of its city above it. The child stands a little lower than on the other maps, so the name stays readable.
- The gate "Pulang" says "Lulus 6-4 dulu" until the boss is passed. It needs no stars. After that it is a blue button, and `onHome` plays EndingScreen again.
- `badge` puts the Jagoan Cabang badge beside the bus.
- In the game the road ends behind trees, with only the red roof of the first warung in view. The open warung of the mockup, with its name and Nenek, is not built: it would give away the ending.
- In the game the land is four clear districts with models on the ground: tea hills, a joglo before the volcano, a beach with the split gate, and a square with Monas. The mockup has the older, busier scenery.
- On a small phone about 75px of the scenery is cut off on each side.
