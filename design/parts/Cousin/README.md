# Cousin

Bimo or Tala, the two players.

- `who` is `bimo` or `tala`.
- `mood` is `calm`, `happy`, `think` or `determined`. There is no sad mood. After a failed shift, use `determined`.
- `pose` is `rest` with both hands on the counter, `wave`, `cheer`, `own`, `map` or `none`. In `own`, Bimo rushes with a bag and Tala writes in her notebook. `map` is the whole body.
- The frame is 160 x 200, the same as Customer. Bimo is drawn at 94% inside it, so give both the same `width` when they stand together.
- Draw them behind the counter. With `rest` and `wave`, the hands lie over its edge. `layer` `body` and `arms` split them, as in Customer.
- `map` is 50 x 89 and has its own soft shadow. Put it to the left of the stage.
- `cheer` reaches about 15% outside the frame on Bimo's two sides and on Tala's right. Bimo's `own` reaches about 35% outside on his left.
- No outline, and the same apron for both. `apron: false` takes it off, only for the opening. It works with every pose.
