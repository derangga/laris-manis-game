# HypermarketScene

The inside of the hypermarket: tall shelves with sale signs, glass doors to the city, balloons, an orange awning and the counter. It is the World 5 version of MinimarketScene.

- `counter`, `closing`, `lampX` and `layer` work as in MarketScene. At closing time a shutter with an orange edge comes down and the street gets dark.
- `night` is for stage 5-4 and its results. The sky outside is dark blue with a moon, stars and lit windows, and colored bulbs hang under the awning. The shop itself stays fully bright, so it does not look like a failed shift.
- `clock` hangs the shop clock at night, from "23.50" to "00.00". It is part of the scenery. The shift clock is at the top of the screen.
- The sign says "Baru buka!" by day and "Obral malam!" at night. Pass `sign: false` when Nenek or a crowd stands there, and on a small phone.
- Everything on the shelves is paler than the items on the belt.
