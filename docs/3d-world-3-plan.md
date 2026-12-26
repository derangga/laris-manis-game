# World 3, the bakery, in 3D: plan

26 December 2026. The owner asked to build Worlds 3 and 4 in one go with the recommendations of Claude, and looks at the end. So every choice below was made by Claude, and the owner may overrule each of them. KB is 1,024 bytes, gzipped.

## Goal, today, and what we want

**Goal.** A child who leaves the market stays in the same village look until the badge of the bakery.

**Today.** World 3 is 2D. Only Worlds 1 and 2 have a model (`apps/web/src/shift/view.ts`). `master` has nothing newer than this branch.

**What we want.** The map, stages 3-1 to 3-4, both results and the badge in 3D for every player. The rules, sums, times, sounds and saves do not change, and `?look=2d` keeps the 2D bakery.

## The one idea behind it

In Worlds 3 and 4 the child counts, packs and scans things in the lower part of the screen, from 147 px above the bottom down. In the market the drawer and the change tray are in exactly that part, and there the camera already shows every face and the open hand above it.

So the bakery and the minimarket **rest in the market's drawer view the whole time**, and a **work table stands in the foreground** and fills the lower part of the picture. The counter with Tala, Nenek and Oyen, the place of the customer and the queue stay at the coordinates of the market. What a child taps lies on the work table as a part of the page, as today.

## The ten answers

### 1. Models: each world has a file for its people and one for its place

The older customers are needed in every later world, and the older places never are. So `market.glb` is split in two, and nobody downloads a place they do not see.

| Stage of | Downloads, each kept on the phone |
|---|---|
| World 2 | village, market-people, market |
| World 3 | village, market-people, bakery-people, bakery |
| World 4 | village, market-people, bakery-people, minimarket-people, minimarket |

- Each file borrows from all before it. A child who comes from the market has the first two already.
- **Limits:** the two market files together keep 560 KB. `bakery-people` 260 KB, `bakery` 360 KB.
- A model of people uses only the pictures of the village, `kembang` and its own faces. The picture places 7 and 10 (`brick`, `ground-far`) belong to the place that is shown.
- The market must look the same as before, to the vertex.

### 2. Downloads

- The bakery's two files start to download on the market map once the bakery is open, as the market does from the World 1 map.
- If a child taps a stage before they are in, the map waits at most 4 s, then that stage is 2D and the next one 3D, as today.
- Pictures of this world are asked for by its set, so the service worker keeps them only after a visit.

### 3. The bread is a picture from Blender, on the page

- The groups, trays, open boxes and pieces stay buttons of the page, with their places, sizes, words and sounds. A tap, a keyboard and a screen reader work as today, and no bread can hide behind other bread.
- Their flat drawings become small pictures rendered in Blender with the village shader, from one fixed camera. So they look like things on the 3D table.
- In 3D are: the closed box with a bow, the bag, the notes, the cake and the flowers.

### 4. Packing

The box is 147 to 88 px above the bottom and the trays under it, at the places of today: five trays are 75 px wide at 640 x 360. A tray moves as today. No face or hand is that low in the picture, so nothing is covered.

### 5. Speed

3-3 has at most 7 people in view and 3-4 at most 6, against 8 in 2-4. The room may have 30,000 triangles, as the street of the market. Nobody strolls by. If it is too slow, first the outlines of those who wait go, then their shadows.

### 6. The wedding

- Garlands and flowers are one part of the model that is drawn only in 3-4.
- The cake stands on the counter between the customer and Nenek. For each served customer a tier drops in. With reduced motion it is there at once.
- Both results of 3-4 show the flowers and the cake as far as it got.

### 7. The clothes of the bride and groom

The kebaya has a straight cloth to the ankle, narrow enough that the walk does not push a knee through it, and it is bound to the hips and thighs like the long dress of Ibu. No train, no veil, no wide sleeve. The groom wears a beskap jacket over a batik cloth and a blangkon-like cap.

### 8. The guides

The hand points at things of the page, which keep their places. Only Nenek's bubble moves: it uses the places that the market has while the drawer is open (over the heads).

### 9. The map

The camera and the circles of `bakery-map.ts` stay. The road goes from the bakery to the minimarket. The gate keeps its three states, which are part of the page.

### 10. Memory and JavaScript

One world is in memory at a time. What only 2D draws of the bakery moves to its own file, as `market-drawings.ts`. The limits of 1-1 stay. 3-1 gets two checks of its own, set from the measured size plus 5%.

## What can go wrong

The same as in World 2, with the same answers: a model that is late or fails gives a 2D shift, a lost WebGL context is built again, and old saves are not touched. New: one of four files may be missing offline, and then the stage is 2D.

## Not in this plan

New sounds or words, a movable camera, Worlds 5 and 6, `design/rules.md` and `docs/tech-stack.md`.

## Risks

No cheap phone has run any 3D world. Nobody but Claude has seen the new people before they were in the game.

## What came out, 26 December 2026

World 3 is built: the map, the four stages, both results and the badge. The sizes are gzipped bytes from `bun run size`, with World 4 in the build. The owner approved the limits marked "new" on 26 December 2026.

| | Measured | Limit |
|---|---|---|
| The two files of the market | 404,263 | 573,440 |
| People of the bakery | 211,680 | 266,240 (new) |
| Bakery | 146,528 | 368,640 (new) |
| JavaScript of 1-1 in 2D | 99,467 | 102,400 |
| JavaScript of 1-1 in 3D | 107,377 | 114,688 |
| JavaScript of 3-1 in 2D | 172,366 | 181,248 (new) |
| JavaScript of 3-1 in 3D | 142,213 | 148,480 (new) |

A child who comes from the market downloads about 620 KB more for World 3. Nothing of it is in the first visit.

On an Apple Silicon Mac, 3-3 and 3-4 run at 60 frames a second at 844 x 390 with three pixels to a point, with 88,000 and 93,000 triangles drawn in a frame with the shadow, against 128,000 in 2-4. That says nothing about a cheap phone: **nobody has measured this on one yet.**

What is different from the plan above:

- **The patience bar lies beside the customer's chin**, over the front of the counter. Under the face it covered the mouth of the bride and groom.
- **A served customer holds the bag and the boxes up on their hand**, and leaves close to the queue. The work table hid what hung from the hand.
- **Nenek's drawing stands beside her words, and is small on every screen.** At 844 x 390 five large rows reached behind the top bar.
- **Her blocks may cover people in the queue**, as in the market. They never cover the customer, Tala or Nenek.
