# PriceShelf

The shelf where the player looks up a price that the shop computer does not have. World 4, stage 4-4.

- `item` is the item to find. `goods` is six items with their prices, and `item` is one of them.
- `onPick` receives the item that was tapped. The same item closes the shelf and puts its price on the receipt.
- A wrong tap is not a mistake. The game says "Bukan yang itu. Cari yang sama, ya." After three wrong taps, set `point`: Nenek says "Yang ini!" and the item turns yellow.
- `onClose` closes it without a price. The player can open it again.
- It is 250px wide on a small phone, and it covers the scene but never the number panel.
