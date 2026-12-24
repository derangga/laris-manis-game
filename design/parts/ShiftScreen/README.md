# ShiftScreen

The whole solo shift, put together from the parts above. Six states at 640 x 360, and one at 844 x 390.

- Use it as the starting point for new shift screens, and to check a changed part in place.
- `step` follows the sale: `ask`, `give`, `pay`, `done`.
- `miss` counts wrong answers. 1 makes the customer puzzled, 2 brings Nenek's hint, 3 shows the blocks.
- The hint starts from the biggest price. With two items it says "Mulai dari 4. Lalu hitung 3 lagi."
- `items` is a list of `kind`, `price` and `known`. Set `known` to false until the player checks it.
- `timer` set to false hides the clock and the patience bar, for no-timer mode.
- `width` and `height` set the screen. It holds no game logic, so pass the state in.
