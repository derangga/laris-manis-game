# World 5, the hypermarket, in 3D: plan

27 December 2026. The owner approved the recommendations in advance and asked for the whole world in one go, with one test at the end. So every choice below was made by Claude, and the owner may overrule each of them. KB is 1,024 bytes, gzipped. World 5 follows [3d-world-3-plan.md](3d-world-3-plan.md) and [3d-world-4-plan.md](3d-world-4-plan.md) where this plan says nothing else.

## Goal, today, and what we want

**Goal.** A child who finishes the minimarket walks into a hypermarket with discounts, a rush and a midnight sale, in the same village look.

**Before this plan.** World 5 had a design and 12 issues (#90 to #101), and no code. The gate on the World 4 map said "Segera buka". `master` has nothing newer than this branch.

**What we want.** The map, stages 5-1 to 5-4, both results and the badge, only in 3D. The rules, sums, prices, times, sounds and saves of Worlds 1 to 4 do not change.

## The fourteen answers

### 1. When 3D does not work

There is no 2D hypermarket, so World 5 gets a **light 3D** instead: one pixel for each point, no outlines, and no moving shadows. The same people, places and goods, so nothing has to be drawn twice.

| Case | Worlds 1 to 4, as today | World 5 |
|---|---|---|
| A shift is slow, in any world | The next shifts are 2D | This shift and the next ones in World 5 are light 3D |
| The model is late | 2D after 4 s | The child stays on the map and reads "Sebentar, hypermarketnya disiapkan dulu." A tap on something else cancels it |
| The model does not download | 2D | Nenek's card about the internet, with "Coba lagi", on the map |
| `?look=2d` | 2D | 3D, as there is nothing else |
| No WebGL2, or the shader does not build | 2D, or today's message | Nenek's card on the map: this phone cannot show the hypermarket, the other shops still work |
| The graphics are lost during a shift | They are built again | The same |

A shift starts only when its picture is there. No shift that did not start is counted, so no star and no failed try is ever written for it.

### 2. The rules

- **Used again:** scanning, one sum at a time (`Line`), payment and change, the four normal items with their prices.
- **New, in `packages/game/src/deals.ts`**, which registers itself like `basket.ts`, so the first download does not grow: the discount as the first sum, the pieces to pay for, big items, and payments of 150 and 200.
- **The rush** is part of `shift.ts`: the end of "Serbu!" is a deadline of its own, and all others move by 1.8 s. A pause moves it like every deadline.
- The orders of Worlds 1 to 4 stay the same for the same seed. A test compares them with a stored fingerprint.

### 3. The models

| File | What is in it | Limit |
|---|---|---|
| `hypermarket-people` | Six bodies for five customers | 300 KB |
| `hypermarket` | The room, the shutter, three views outside, the bulbs, two signs, the fan and the rice cooker | 360 KB |

They borrow from `village`, `market-people`, `bakery-people` and `minimarket-people`. The 16 older customers have their face pictures there. The new ones need five more: the twins share one.

### 4. Memory

World 4 has 32 pictures of 512 x 512 in graphics memory, 1.4 MB each. World 5 has 37, so about 73 MB in all against 66 MB (calculated). **A phone loads everyone.** Loading only those of a stage would save about 6 MB at most, and each stage would then need its own download step.

### 5. Downloads

From the World 4 map on, once the hypermarket is open, as in the other worlds. Nothing of it is in the first visit. A child who taps before it is there sees the message of answer 1.

### 6. Si Kembar and Bang Kuat

- **Si Kembar** are two bodies that the game draws for one customer, side by side across the way they walk. Both walk, ask, wave and cheer. Only the one nearer to the counter pays and takes the bag. Their bar lies a little lower, under both chins, as it lies beside the chin in Worlds 3 and 4.
- **Bang Kuat** has his own shape on the shared skeleton, with the shoulders set outward. If that is not enough, the game turns his upper arms outward by a measured number of degrees in every movement.
- The walk tests keep 0.7 m between either of them and anyone else.

### 7. The belt at 640 x 360

The places of `DealItem` in the design fit before the scanner, which starts at 236 px:

| Order | Widths and gaps | Ends at |
|---|---|---|
| 6 shirts and a normal item | 136 + 16 + 64 | 220 |
| Half price bag, fan, rice | 84 + 7 + 74 + 7 + 56 | 232 |
| 6 pieces and a rice cooker | 136 + 16 + 74 | 230 |

The big item comes second and the normal one last, as in the approved picture. A test checks these places, the ribbons, the ½ mark and the tags.

### 8. The rush

- Four people wait at the places of 2-4, whose walks and hats are tested already.
- **They come in from the back left, not from the right.** From the right they would walk through the counter and Nenek. They come 0.12 s after each other, the farthest place first, and stand before "Serbu!" is over.
- After customer 3, two of the four turn around and walk out where they came in.
- **Pause:** the rest of the 1.8 s comes back. **No timer:** the same rush, orders and words, without bars. **Reduced motion:** the crowd is there at once. **A first customer who gives up:** "Sebentar lagi ramai!" shows as they leave, and the rush starts with customer 2.
- The gap is 0 s only between customers 2 and 3. Before and after it is 2 s, so that a child can breathe.

### 9. The big item

It is a picture on the belt, and after the total a live 3D thing on the counter, where the wedding cake stood: between the customer and Nenek, clear of the note, the faces and the queue. When the customer leaves it goes with them on the open palm, and the bag hangs from the other hand.

### 10. The night of 5-4

- Only what is seen through the doors is dark: a third view with a moon and lit windows, in dark colors of its own. The light in the room does not change. It costs that view and the bulbs.
- The shop clock is text on the page, as the number of the scanner is. It goes from 23.50 to 00.00 with the shift clock. Without a timer it goes with the customers served.
- **Two people wait in 5-4**, not the four of the design picture. Four people mean "hurry" since 5-3, and 5-4 has no rush.

### 11. Speed

| Stage | People in view at most | Against |
|---|---|---|
| 5-3, rush | 8, or 9 bodies with Si Kembar | 8 in 2-4 |
| 5-4 | 6, or 7 bodies | 7 in 4-4 |

The room may have 20,000 triangles. If it is too slow, the light 3D of answer 1 comes: first the outlines go, then the moving shadows, then the pixels.

### 12. Guides and Nenek's help

The hands point at the page, as in World 4. `HalfBlocks` and `FreeGroups` go into the bubble that already holds the rows of a multiplication, which is larger than both.

### 13. The maps

The circles of `HypermarketMapScreen` stay. The World 4 picture is made again with the hypermarket finished and lit. **Everyone sees the same one**, also with the gate still closed: the sign says what is missing, and an open shop is a better goal than a building site.

### 14. JavaScript

About 165,000 bytes for 5-1 (estimate from 4-1, 157,781). Limit: 172 KB (176,128 bytes), only in 3D. The limits of 1-1 stay.

## The order of the work

| Part | Issues | What to try on a phone |
|---|---|---|
| 1. Rules | #90, #91 | Nothing yet |
| 2. People, goods, room, map and badge pictures | #92, #93 | Look at the pictures |
| 3. Half price and free items | #94, #95 | `/dev/shift?stage=5-1` and `5-2` |
| 4. Help, guides | #96, #100 | The same with `&guide=on`, and three wrong answers |
| 5. Rush, midnight sale | #97, #98 | `5-3` and `5-4` |
| 6. Map, gate, results, badge | #99 | From the World 4 map |
| 7. Sounds and music | #101 | `/dev/sound` |
| 8. Checks and the report | | All five worlds once |

## What can go wrong

- **The gate opens for children who passed 4-4 already.** Their saves have all they need, and nothing in them changes.
- **An older version of the game** reads a save with World 5 stars: it keeps stages it does not know (`isSavedStageId`).
- **A phone that is slow even with light 3D** still plays, with fewer pictures a second. There is nothing below it.

## Where the documents do not agree

- 5-3 may have totals of 21 to 83, but its orders alone could also give 16 to 84. The range counts, and the game picks again outside it.
- The design slides the crowd in from the right and shows four people in 5-4. See answers 8 and 10.
- The system design says a rush has no gap between customers. This plan reads that as between customers 2 and 3.
- The issues ask for flat shop, people, goods, map and closing art. The owner replaced that with 3D.

## Not in this plan

World 6 and its gate, co-op, new prices, `design/rules.md`, `docs/tech-stack.md`, and a 2D hypermarket.

## Risks

No cheap phone has run any 3D world, and World 5 is the first without a 2D one behind it. The owner sees the look only at the end.

## What came out, 27 December 2026

World 5 is built: the map, the four stages, both results by day and at night, and the badge. The sizes are gzipped bytes from `bun run size`. The limits marked "new" are Claude's proposal, which the owner approved in advance.

| | Measured | Limit |
|---|---|---|
| People of the hypermarket | 226,879 | 307,200 (new) |
| Hypermarket | 77,348 | 368,640 (new) |
| JavaScript of 5-1 in 3D | 164,098 | 176,128 (new) |
| JavaScript of 1-1 in 2D | 101,002 | 102,400 |
| JavaScript of 1-1 in 3D | 110,330 | 114,688 |

A child who has Worlds 1 to 4 downloads about 485 KB more for World 5, of which 304 KB are the two models. The whole game with one child is about 4.5 MB. Nothing of World 5 but 1 KB of styles is in the first visit.

On an Apple M4 Mac, the rush of 5-3, 5-4 and 2-4 all run at 60 frames a second at 844 x 390 with three pixels to a point, which is as fast as that screen goes. The rush draws 126,000 triangles in a frame with the shadow, 5-4 draws 104,000 and 2-4 draws 150,000. That says nothing about a cheap phone: **nobody has measured this on one yet.**

Claude played all five worlds once from a new save, by script in Chromium. All 20 stages had 3 stars after a reload. Going through the five worlds five times left one WebGL context and about 7 MB of JavaScript memory, and it leveled off.

Every row of the table in answer 1 was tried: slow, late, missing, no WebGL2, and graphics that were lost in the middle of the rush.

What is different from the plan above:

- **"Sebentar lagi ramai!" and "Fiuh, sepi lagi." stand where the customer's bubble is**, and the bubble is away meanwhile. At the place of the design they covered Nenek's face.
- **"Baru buka!" and "Obral malam!" hang only on a wide phone, in the gap of the top bar, while Nenek is silent, and never in 5-3.** The words of the page need their room.
- **The gate "Cabang" stands left of the bus station**, at x 596 and not 718. Over the station the sign hid its clock and its name.
- **The mirrored wave is on the twin who pays.** So both wave with the arm that is away from the other.
- **The big item is drawn at about half its size on the palm**, or it would cross the customer's face as they turn around.
- **Bang Kuat needs no turned arms.** His shape alone keeps them clear of his body in every movement.
- **The twins say "ya, 6!" only for more than one piece.** With a half price item they use the words of everyone else.

Not checked: any real phone or tablet, how the sounds and the music sound, a real screen reader, and what children think of it (#102).
