# World 2, the market, in 3D: plan

26 December 2026. Approved by the owner, and built on the same day. The text below is the plan as it was approved, and the last part says what came out. "Measured" means I ran it today, in a copy outside this folder. "Estimate" means I did not. KB is 1,024 bytes, gzipped, unless it says otherwise.

## Goal, today, and what we want

**Goal.** A child who leaves the warung stays in the same village look until the badge of the market.

**Today.** World 2 is 2D, and only stages that start with `1-` ask for 3D (`apps/web/src/shift/view.ts`). `master` has nothing newer than this branch.

**What we want.** The map, stages 2-1 to 2-4, both results and the badge in 3D, for every player. The rules, sums, times and saves do not change.

**I tried the hardest part first.** I played one customer of 2-4 in 3D, from the greeting to the change, with the people of World 1 in place of the new ones and without a stall. The queue, the drawer and the open hand fit at 640 x 360.

## The ten answers

### 1. A second model that borrows from the village model

The title already loads the village model on every phone that shows 3D. So the market file holds only what is new, and the game joins the two when a market stage opens.

| | Market file | Notes |
|---|---|---|
| **Borrow from the village (recommended)** | about 510 KB | Needs about 1 KB more JavaScript. Without the village model, the market is 2D |
| Everything in one file | about 840 KB | Simpler, but the child downloads the same 330 KB twice |

- **Borrowed:** skeleton, movements, Ibu, the school boy, Bapak, Nenek, Tala, Oyen, the bag, the trays, the basket and the cloth pictures.
- **New, about 510 KB:** the five customers 210 (measured on the people we have: 31 KB for a body, 11 KB for its face picture), the stall and street 170, the ground 85, the seven goods 17, and other pictures and notes 25. All but the customers are estimates.
- **Limit: 560 KB (573,440 bytes).** The village keeps its 600 KB.
- **If it does not fit,** I cut in this order, and show you before and after: things far back in the street, the quality of the ground picture, then triangles of the new customers.

### 2. It downloads on the way to the market

- The model starts to download when the market opens on the World 1 map, after everything that map needs. It never starts on a first visit or before 1-4 is passed.
- It takes about 3 s on slow 4G and 11 s on a very slow connection (calculated for 1.6 and 0.4 Mbit/s).
- **If the child taps a market stage before it is there,** the map stays for at most 4 s. Then that stage opens in 2D, the download goes on, and the next stage is 3D. World 1 works the same way.
- The market's map and badge pictures are kept on the phone only once a child gets to the market. `service-worker.ts` needs a change for that: today every new picture goes into the first download.

### 3. Only one world is in memory

- Opening a market stage frees the village first, and then builds the market. The title or a World 1 stage does the opposite. The maps free nothing, because they do not draw in 3D.
- The market takes about 52 MB of graphics memory, against 45 MB for the village (calculated). The five extra face pictures are most of the difference.
- Reading and building the village takes 35 to 45 ms on this Mac (measured). The market reads two files, so a little more. A cheap phone may need ten times as long, which is a guess until you test one. The map or the title's still picture stays on the screen meanwhile.
- A test goes back and forth five times and checks that only one 3D drawing is left.

### 4. What is shared, and what each world brings

| Shared by both worlds | Each world brings |
|---|---|
| `figures.ts`, `camera.ts`, `pace.ts` and the renderer, as now | Its model file |
| `village.ts`, `things.ts`, `layout.ts`, `backdrop.ts`: they get the place as an input | One file with its places: station, queue, ways, trays, bag, cameras, evening lamps, and the names of its people and goods |
| `road.ts`, `walk.ts`, `VillageMap.tsx`: they get the road as an input | Its map picture, `road.json` and circles |

- The evening lamps and the "Tutup" sign are fixed at the places of the warung today, in the renderer and in `backdrop.ts`. They move to the file of each world.
- `walk.ts` remembers one number for all worlds. After the market map at 2-1, the World 1 map would start a wrong walk. It will remember one stage for each world, and a test checks it.
- The bakery can add its own file later. I build nothing for it now.

### 5. Giving change: a small camera move and no new movement

- **The problem:** at 640 x 360 the tray covers everything below 213 px. With the camera of World 1 the hand that pays is at 218 px, so it would be hidden (measured).
- **The camera** moves back by 15% and looks lower while the drawer is open, so everybody stands higher in the picture. In my try the hand and all faces are above the tray on all three screen sizes.
- **The open hand** is the arm of the movement `Pay` with the wrist turned the other way. It costs 0 KB in the model.
- **The money:** the customer holds out a purple 10 or a green 20 with its number. World 1 has one blue note without a number, so two notes are new. After the tap it lies flat and large on the counter, as today.
- **The change:** the coins slide from the tray to the hand, and the arm goes back. The flat 2D arm of today goes away.
- **The bag** stands on the counter, to the right of the hand. In my try it was behind the note, so it needs its own place.

### 6. Five customers in 2-4

The market always sells two things, and the warung up to five. So the market's camera can stand farther back, and the child sees the queue the whole time.

| At 640 x 360 | Head, from the left | From the top | Width |
|---|---|---|---|
| The customer | 113 to 168 | 173 to 226 | 55 px |
| Waits 1st | 6 to 57 | 154 to 204 | 51 px |
| Waits 2nd | 114 to 156 | 115 to 157 | 42 px |
| Waits 3rd | 68 to 105 | 89 to 125 | 37 px |
| Waits 4th | 109 to 143 | 77 to 112 | 34 px |

- They stand along the open left side of the stall, going back into the street.
- In my try a tall hat covers part of the fourth face. I move the places a little when the real hats exist.
- **Stepping up:** the first one takes the change for 0.35 s and leaves to the front left. The next one comes from behind on the left, so their ways do not cross. In a played 2-4 nobody came closer than 0.73 m to anybody else, measured between the middles of their bodies. I left out Nenek and Tala, who stand close together as in World 1. The exact check in Blender comes in Part 3.

### 7. The guide in 2-1

- Nenek comes when the drawer opens. The village code knows only the guide of World 1, who is there from the start.
- The hand points at the drawer, the tray and Oke. Those are flat and stay where they are.
- **Her bubble is the tightest spot of all.** Between the customer and Tala are only about 150 px on the smallest phone, and her longest line has 47 letters. I have not drawn this yet. Part 3 starts with it. If it does not fit, the bubble goes higher and covers part of the queue, but no face of the customer, Tala or Nenek.
- The customers' own bubbles become narrower too, with two lines. In my try one covered Tala's face.

### 8. Fast enough: about the same work as today

| | People at most | Triangles in the heaviest frame |
|---|---|---|
| 1-4 today | 8 | 145,916 |
| 1-3 today, the heaviest | 8 | 147,974 |
| 2-4 with two people strolling by | 10 | 173,780 |
| **2-4 without them (recommended)** | **8** | **about 147,000** |

- Measured with today's people and the warung as the background. The numbers count shadows and outlines, which draw a person three times.
- So people stroll by in 2-1 to 2-3, and not in 2-4. The street itself must stay at about 30,000 triangles, as the village.
- **If it is too slow, I leave out first:** the strolling people, then the outlines of those who wait, then their shadows. A phone under 40 frames a second still gets 2D for the next stage, as now.

### 9. The map, and the smooth walk on both maps

- The road goes from Nenek's stall, between other stalls, to the bakery at the top right. **The circles stay where they are.** They are at the same heights as those of World 1, whose camera I use again.
- **The smooth walk** needs 40 pictures for each of three directions. I rendered them with the walk of the story:

| Pictures in a round | One child | More than today |
|---|---|---|
| 10, as today | 118 KB | |
| 20 | 166 KB | 48 KB |
| **40 (recommended)** | **335 KB** | **217 KB** |

- A player downloads only their own child, and both maps use the same file.
- The feet slip today because one round always covers the same length, while the child gets smaller farther away. The new walk uses the size of the child at each spot.
- With the speed of the story, the way to the next stage takes about 3 s, against 2 s today.
- This changes the map of World 1, so you see a film of before and after first.

### 10. JavaScript: 2-1 is already over the two limits, in 2D

| Measured today | 2D | 3D |
|---|---|---|
| Stage 1-1 | 97,332 of 102,400 | 100,303 of 114,688 |
| Stage 2-1 | 144,071 | 147,042, with the World 1 code as it is |

- The two limits stay for 1-1, which is what a first visit downloads. Stage 2-1 has never fitted in them, because change and the market's drawings add 46,739 bytes.
- In 3D the child does not need the flat street, people and goods. I put those in a file of their own, for 2D only. I expect about 135,000 bytes for 2-1 in 3D (estimate, with the new code).
- **Two more checks for 2-1:** 147,456 bytes (144 KB) in 2D and 143,360 bytes (140 KB) in 3D.

## The order of the work

After each part I stop, show pictures and wait for you. You do nothing in Blender: scripts make everything. To look around yourself, open the `.blend` file I name, and hold the middle mouse button to turn the view.

| Part | What I make | What you try on your phone |
|---|---|---|
| 1. The look | In Blender: the stall with a customer, the five new people side by side with three moods, and the seven goods at the size of a small phone. Also the real size of the model | Look at the pictures. **I go on only after your yes** |
| 2. A customer from start to end | The shared code, the market model in the game, and giving change | Stages 2-2 and 2-3 |
| 3. The rest of the shift | The guide in 2-1, the queue of 2-4, both results | Stages 2-1 and 2-4, one passed and one failed |
| 4. Map and badge | The market map, the smooth walk on both maps, the badge | Pass a stage and watch the child walk. Earn the badge |
| 5. Loading and checks | Downloads, memory, offline, 2D when 3D fails, all tests, and the report you asked for | All of World 2, then once more without internet |

Parts 2 to 4 are split over up to three helpers who never share a file, and I check their work.

## What can go wrong

| Problem | What happens |
|---|---|
| The market model or the village model does not load | The stage is 2D, as today |
| The phone drops the graphics | The 3D drawing builds itself again, as in World 1 |
| The child is offline before the first visit to the market | Nenek's card about the internet, as today |
| Someone has an older version of the game | The update brings the new files for the worlds they have, as today |
| Old saves | No effect. Nothing in a save is about drawing |
| World 1 changes by accident | A test compares its model file and its places with today's |

`?look=2d` keeps the 2D market, so its drawings stay in the code.

## Not in this plan

- The bakery, the minimarket and their maps
- A choice of camera, real shadows on faces, new sounds or new words
- `design/rules.md` and `docs/tech-stack.md`, which you update

## Risks

- **The size of the stall and street is my largest guess.** Part 1 replaces it with a real number, before any code depends on it.
- **No cheap phone has run any of this.** My speed numbers are counts, not frame rates.

## Decided by the owner, 26 December 2026

1. The limit of the market model is 560 KB (573,440 bytes).
2. Stage 2-1 gets its own JavaScript limits: 147,456 bytes in 2D and 143,360 bytes in 3D. The limits of 1-1 stay.
3. The smooth walk of the story comes to both maps. The owner sees World 1 before and after first.
4. People stroll by in 2-1 to 2-3, and not in 2-4.

## Part 1, measured in Blender

- The market model is 390,310 bytes gzipped, of the 573,440 allowed. It has 25,437 triangles for the street with its shadows, and 4,500 for each of the five people. This was measured with a trial copy of the export script. The real export script comes in Part 2.
- The queue of 2-4 stands at (-3.12, 0.18), (-2.8, 1.3), (-2.4, 2.4) and (-3.8, 2.9). At the places of the trial version, the cook's hat covered the mouth of a child behind him. At these places, no hat covers a face in any order of the eight customers.

## What came out, 26 December 2026

All five parts are built. The sizes are gzipped bytes, from `bun run size`.

| | Measured | Limit |
|---|---|---|
| Market model | 401,804 | 573,440 |
| Village model, not changed | 600,097 | 614,400 |
| JavaScript of 1-1 in 2D | 99,147 | 102,400 |
| JavaScript of 1-1 in 3D | 104,209 | 114,688 |
| JavaScript of 2-1 in 2D | 141,109 | 147,456 |
| JavaScript of 2-1 in 3D | 121,241 | 143,360 |

What is different from the plan above:

- **Nenek stands on the customer's side of Tala.** In the plan Nenek stood on the other side, and the tails of her bubbles ended at Tala. It looked as if Tala was speaking.
- **While the drawer is open, Nenek's words go over the heads.** Between the customer and Nenek there is no room for three pieces of money. So her help with blocks is low and wide there, with the money beside the blocks. It covers part of the queue, but not the customer, Tala or Nenek.
- **On a small phone a customer's bubble hangs over the customer**, with its tail down. Beside the head there is no room, and a tail at the side pointed at the child who waits behind.
- **The next customer steps up a little later** where the last one still takes the change, and the walk into the picture is slower, because the market's queue starts farther from the edge.
- **The 2D drawings of the market are kept on the phone too**, five seconds after the child opens it. Without them, a phone whose 3D fails without internet would show no picture.
- **About 1.9 MB of the warung's shapes stay in memory during a market stage**, because the market file is joined to the whole village file. It does not grow, so I left it.
- **The World 1 map has the smooth walk too**, since the owner saw the film of before and after. From stage to stage it takes 2.8 to 4.2 s. The old walk took 1.6 to 2.1 s, and its feet slipped.

Not measured: the frame rate on any phone.
