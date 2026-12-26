# World 4, the minimarket, in 3D: plan

26 December 2026. Made together with [3d-world-3-plan.md](3d-world-3-plan.md), which has the shared idea (the drawer view and the work table), the split of the models and the rules for pictures. Every choice was made by Claude, and the owner may overrule it.

## Goal, today, and what we want

**Goal.** The last world that can be played today is in the village look too, so the whole game is.

**Today.** World 4 is 2D. Two queues exist only in the 2D scene (`basket/queues.ts` works in pixels).

**What we want.** The map, stages 4-1 to 4-4, both results and the badge in 3D. The rules, sums, prices, times, sounds and saves do not change.

## The eleven answers

1. **Models.** `minimarket-people` has the five new customers, limit 260 KB, and `minimarket` the shop, limit 360 KB. The 11 older customers come from `village`, `market-people` and `bakery-people`. No child downloads an older place.
2. **Downloads.** From the bakery map once the minimarket is open. Late or missing means 2D for that stage, as in the other worlds.
3. **The counter.** The belt, the items, their tags and the scanner are parts of the page, as pictures from Blender. The number on the scanner is text on top. Sliding, taps, keyboard and screen reader stay as they are. The work table under them is 3D.
4. **Bundles.** The places of `beltRow` stay: 5 pieces in two rows and two single items fit at 640 x 360, and the front row never hides more of the back row than today.
5. **Two queues.**
   - The left one stands at the place of the customer. The right one stands in the aisle in front of the counter, about 1 m to the right.
   - The one who is picked pays at the place of the customer. If that is the right one, the left one steps back to the first waiting place while they walk over.
   - If the left one is picked, the right one walks through the aisle in front of them to the first waiting place. The next one of that queue waits behind.
   - Who gives up leaves to the nearer side: the left one and those who wait to the left, the right one through the aisle to the right.
   - A test plays every pick and every moment of giving up, and checks that two people are never closer than 0.55 m, and 0.7 m for the suitcase and the wide hat.
6. **The price shelf** stays a flat panel with pictures from Blender. A child must read six prices and tap them, and the panel does that today.
7. **The evening of 4-4** is new light on the same room: the shader's evening at about half strength, the shop lamps on, and three parts that are drawn only then: the sunset outside, the flags and the sign. It costs only those parts.
8. **Speed.** During a choice 4 people are in view, and at most 7 in an order with one who leaves, against 8 in 2-4. The room may have 30,000 triangles.
9. **Guides.** They point at things of the page. For the choice in 4-3 the hand goes halfway between the two front customers as the camera sees them.
10. **The map.** The circles of `minimarket-map.ts` stay. The hypermarket is part of the picture, and its gate says "Segera buka".
11. **Memory and JavaScript.** As World 3. 4-1 gets two checks of its own, measured plus 5%.

## What can go wrong

As in World 3. New: with two queues, the 3D view must use the same clock and the same picks as `queues.ts`, so that the page and the picture never disagree about who is where. So 3D reads the walks of `queues.ts` and only replaces the places.

## Not in this plan

World 5 and its gate, new sounds or words, `design/rules.md` and `docs/tech-stack.md`.

## Risks

Five people and two full worlds of customers mean about 15 face pictures, near 66 MB of graphics memory against 52 MB in the market (calculated). A cheap phone has tried neither.

## What came out, 26 December 2026

World 4 is built: the map with the closed gate, the four stages, both results by day and in the holiday evening, and the badge. The sizes are gzipped bytes from `bun run size`. The owner approved the limits marked "new" on 26 December 2026.

| | Measured | Limit |
|---|---|---|
| People of the minimarket | 214,179 | 266,240 (new) |
| Minimarket | 68,901 | 368,640 (new) |
| JavaScript of 4-1 in 2D | 206,507 | 217,088 (new) |
| JavaScript of 4-1 in 3D | 157,781 | 165,888 (new) |

A child who comes from the bakery downloads about 530 KB more for World 4. The whole game with one child is about 4.0 MB, of which 1.5 MB come with the first visit and 0.6 MB with the village.

On an Apple Silicon Mac, 4-3 and 4-4 run at 60 frames a second at 844 x 390 with three pixels to a point, with 70,000 in both triangles drawn in a frame with the shadow, against 128,000 in 2-4. That says nothing about a cheap phone: **nobody has measured this on one yet.**

What is different from the plan above:

- **The camera stays at the counter for a whole shift with two queues**, because the page has its buttons there.
- **A walk that is cut short is finished first in 3D**, so that nobody turns around in the way of another. 2D plays as before.
- **A walk off the floor takes 1.2 s, and 0.6 s in 2D**, because the way is longer. No time of the rules changes. After 0:00 the walk home starts earlier, so that everyone is out of the picture when the result comes.
- **Who waits second stands farther back** than planned, at (-2.8, 1.75), so that the wide hat has room.
- **The sign "Besok libur!" hangs 0.36 m lower on a wide phone.** The top bar covered its first word there.
- **"Maaf, lain kali, ya." is in two rows on a wide phone**, so that it covers no face behind the one who gives up.
