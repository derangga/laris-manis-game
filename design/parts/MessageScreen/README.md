# MessageScreen

A message from Nenek over the map.

- `message` is `save`, `offline` or `rest`. Every other message in the [system design](../../../docs/system-design.md#messages-for-problems) uses the same card, MessageCard.
- Never show one during a shift, except when the connection drops in co-op.
- `width` below 700 gives the 640 x 360 version. The content is fixed, so use the screen as a picture to build from.
