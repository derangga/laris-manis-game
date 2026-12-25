# DealItem

One item or bundle on the World 5 belt, with its price tag and its discount.

- `deal` is `half` or `free` for the discounted item, which is always the first on the belt. Leave it out for an item at the normal price.
- `half` puts HalfMark on the item. When `solved` is true, the tag shows the old price crossed out in red and the new price beside it. The old price stays, so the child sees where the new one comes from.
- `free` is for bundles of 3 to 6 pieces. When `solved` is true, every third piece gets a red "Gratis" ribbon.
- `price` is the price of one piece before the discount. Without it the tag shows "?" and a tap scans the item.
- `wide` is for the wide phone, `two` for an order with two items, and `withBig` for an order that also has a big item, so the others get smaller.
- `kipas` and `penanak` are drawn larger than the rest. Do not give them a discount.
