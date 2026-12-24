# MapStage

One stage on the world map, with its best result.

- `stage` is the number, such as "1-3" or "2-1". It also sets the place in the spoken label. In World 6 that is the city, such as "Bali 6-3".
- `state` is `played` (blue), `next` (red and larger) or `locked` (dark, with a lock and no stars).
- Only one stage is `next`, because red means "do this now". When every stage has stars, none is red.
- `stars` is 0 to 3. `gold` adds the ribbon at the upper right.
- The whole 84 x 96 box can be tapped. A locked stage cannot.
