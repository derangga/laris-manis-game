# BeltItem

One item on the belt, or one bundle of the same item, with its price tag.

- `count` is 1 to 5. Two or more pieces are wrapped as a bundle, and four or five stand in two rows. Only items up to 10 come in bundles.
- `price` is the price of one piece. In a bundle the tag shows a small picture of one piece beside it, so the player multiplies.
- Without `price` the tag shows "?" with a dashed edge, and a tap scans the item. A bundle needs one tap.
- `searching` adds a magnifier to the "?". A tap then opens PriceShelf.
- `slide` moves only the picture to the scanner and back. The tag stays in its place.
- `wide` is for the wide phone, and `two` is for an order with two items, which has room for larger pictures.
