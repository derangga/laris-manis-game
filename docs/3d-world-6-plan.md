# World 6, the four branches, in 3D: plan

29 December 2026. KB is 1,024 bytes, gzipped. World 6 follows [3d-world-5-plan.md](3d-world-5-plan.md) where this plan says nothing else. Numbers marked "estimate" are not measured yet.

## Goal, today, and what we want

**Goal.** A child who finishes the hypermarket sells souvenirs in Bandung, Yogyakarta, Bali and Jakarta, in the same village look.

**Today.** World 6 has approved screens and rules, and no code or models. `design/pictures/BranchScene.webp` shows the shops flat. World 5 is the only world without a 2D look (`ONLY_SOLID` in `apps/web/src/shift/view.ts`).

**What we want.** Stages 6-1 to 6-4 can be played to a result on `/dev/shift` first, and from the map after that. Nothing changes for Worlds 1 to 5: not their models, orders, saves or size limits.

## The answers

### 1. Files: one for the five customers, one for each city

| File | What is in it | Which stage loads it |
|---|---|---|
| `branch-people` | The five new customers with what they carry | All four |
| `bandung`, `yogya`, `bali`, `jakarta` | A whole shop: the shared part, and the window, shelves, floor and hanging things of that city. `jakarta` also has the sign and its cloths | 6-1, 6-2, 6-3, 6-4 |

Every chain is `village`, `market-people`, `bakery-people`, `minimarket-people`, `hypermarket-people`, `branch-people`, and then one city. A city borrows skeleton, looks and pictures from the people files. It never borrows from another place, as in Worlds 3 to 5.

**The shared shop is in all four files.** One script builds it once, and the export writes it into each city.

| Option | A shift loads | All four cities | Cost |
|---|---|---|---|
| **A. The shop in each city file (recommended)** | 1 place file | About 60 KB more (estimate) | None in the code. The chain works today |
| B. A `branch` file, and four small ones | 2 place files | The smallest | A place may fill only two picture slots, and the shop and the city both need them. So the reader of the model and the exports change |

If the shared shop came to more than about 60 KB of each file, B would be better. The whole hypermarket is 75 KB, so that is not likely.

**In the code**, `WORLDS` in `village.ts`, `GROUNDS` in `ground.ts` and `SOLID` in `view.ts` get four entries: `"6-1"` to `"6-4"` beside `"1"` to `"5"`. A stage takes the entry with its own name, or else that of its world. The set in `world/load.ts` stays one for all of World 6, because the page is the same in each city.

**Only one city is in memory.** Going from 6-1 to 6-2 frees the first shop and builds the next, as going to another world does today.

### 2. The service worker, and what is downloaded ahead

- The worker keeps every `.glb` once the game asks for it, under its own name. That already works for the new files.
- It also pairs `<name>-people.glb` with `<name>.glb`, so that an update brings the people to a phone that has the place. `branch-people` has four places. So `service-worker.ts` gets a short list with the places of a people file whose name does not say them: `branch-people` belongs to the four cities. A test checks it.
- `fetchAhead` takes a stage in place of a world. The hypermarket map asks for 6-1 once World 6 is open. The World 6 map asks for the newest stage that is open, so 6-2 downloads after 6-1 is passed.
- A child who is offline and has not downloaded a city reads Nenek's card about the internet, as in answer 3.

### 3. When 3D does not work

The same light 3D as World 5, and the same six cases:

| Case | What the child sees |
|---|---|
| A shift is slow | This shift and the next ones in Worlds 5 and 6 have no outlines and no moving shadows, and one pixel for each point |
| The model is late | The map, with "Sebentar, cabangnya disiapkan dulu." A tap on something else cancels it |
| The model does not download | Nenek's card about the internet, with "Coba lagi", on the map |
| `?look=2d` | 3D, as there is nothing else |
| No WebGL2, or the shader does not build | On the map: "Cabang belum bisa dibuka di sini. Kamu masih bisa main di toko lain, ya." |
| The graphics are lost during a shift | They are built again, and the shift goes on |

No star and no failed try is saved for a shift that did not start. The messages come with the map in #115.

### 4. Limits

| What | Estimate | Limit |
|---|---|---|
| `branch-people` | 200 KB | **260 KB** |
| `bandung`, `yogya`, `bali`, each | 60 to 90 KB | **160 KB** |
| `jakarta`, with the sign | 70 to 100 KB | **160 KB** |
| Sharp floor of a city, phone | 40 to 80 KB | **250 KB**, as today |
| Sharp floor of a city, large screen | 70 to 140 KB | **400 KB**, as today |
| JavaScript of 6-1 in 3D | 145 KB | **160 KB** (163,840 bytes) |

The estimates come from World 5: its people are 217 KB for six bodies, its place is 75 KB, and its JavaScript is 137 KB today. The limits of Worlds 1 to 5 stay.

A room has at most 20,000 triangles, and each customer 4,500 with what they carry, as today.

**Download.** All of World 6 is about 750 KB on a phone (estimate): 200 for the people, 300 for the four cities, 200 for their floors, and the rest for pictures and JavaScript. The first shift needs about 350 KB of it.

**Memory.** World 5 has 37 pictures of 512 x 512 in graphics memory. World 6 adds five faces, so 42. That is about 80 MB in all against 73 MB (calculated). Everyone is loaded, as in World 5.

**People in view.** Two wait in every stage, as in 5-4. So at most 6 are in view: the customer, two who wait, one who leaves, the child and Nenek. That is fewer than the 8 of 5-3.

### 5. The five customers

All five use the shared skeleton. The hand that pays stays empty. The other one carries something, as Bu Kupon's coupons do today.

| Customer | What they carry | How |
|---|---|---|
| Teh Syal | Nothing | Her long scarf makes her shape |
| Pak Dalang | The mouse deer puppet on its stick | In the other hand, at the height of his shoulder |
| Bli Selancar | His surfboard | **On his back, on a strap over his chest.** It stands upright and shows beside and above his head |
| Kak Konten | A phone on a stick | In the other hand, over her shoulder |
| Bos Cilik | A briefcase | It hangs from the other hand |

- **Why the surfboard is not under his arm:** the arm swings as he walks, and the board would swing through people in the queue. On his back it moves only with his body. The walk test keeps 0.7 m between him and others, as with Bang Kuat.
- **They wave with one hand.** Today a wave lifts both arms, so the briefcase would fly over his head. Pak Dalang, Kak Konten and Bos Cilik wave with the empty one. The bag stands on the open palm, as in Worlds 3 to 5.
- **Bos Cilik is 0.86 of full size.** The smallest customers today are the twins, with 0.91. His feet are on the same floor, so he is smaller on the same line. A test checks his bar, his bubble and his note.

**Five notes.** The hand holds the first note as today, and up to four behind it, each turned a little further about the pinched end. Notes of 100 are in front, and the one 50 is at the back, where its blue shows. On the counter they lie as a fan in the same order. Only the front number has to be readable, because the customer says the amount: "Ini 450, ya." One tap takes them all. If five notes cover a face or leave the picture, the step between them gets smaller, not the notes.

### 6. The belt at 640 x 360

The items start at 4 px and the scanner at 236 px. The numbers come from the mockup's own function, for every order that the rules allow.

| Order | Widths and gaps | Ends at |
|---|---|---|
| 6-1, 50%: jacket, umbrella, bag | 96 + 4 + 54 + 4 + 54 | 216 |
| **6-2: 3 boxes, 5 loose bakpia, batik shirt of 100** | 157 + **6** + 69 | **236** |
| 6-3: 5 bracelets, beach cloth, batik shirt of 100 | 101 + 4 + 54 + 4 + 69 | 236 |
| 6-4: 3 boxes, jacket with a percentage | 78 + 8 + 104 | 194 |
| 6-4: 3 boxes of bracelets, jacket, bajaj | 101 + 4 + 69 + 4 + 54 | 236 |

In 6-2 the boxes are 38 px, two below and one on top. The loose pieces are 30 px, three behind and two in front. The whole group is one button, 157 px wide. The mockup has a gap of 8 there, and then a shirt of 100 ends at 238, inside the scanner. So the gap is 6.

At 844 x 390 the widest order ends at 354, and the scanner starts at 404.

### 7. The sign of 6-4

**In two rows, not one: "Laris Manis" above "Jakarta".** In the mockup the sign is one row of 226 px under the top bar. In the village look the heads are higher there, and at 640 x 360 the customer's bubble has that place. In two rows it needs about 150 x 48 px at both phone sizes, and its letters get larger.

- **Where:** behind the counter, between the customer and Nenek, right under the top bar. In 6-4 the bubble stands under the sign, beside the customer's face.
- **The cloths:** three parts of the model, one over each word. After each customer served one falls, and the words appear in order: "Laris", "Manis", "Jakarta". It falls behind the counter in under a second. With reduced motion it is gone at once.
- **While Nenek helps,** her bubble covers the sign. The sum matters more.
- **After a passed shift** the whole sign hangs from the front edge of the counter, where "Tutup" hangs after a failed one. **All cloths are off, also with two customers served.** Two are enough to pass, but there are three cloths. The name of the branch must not stay covered after a success.
- **After a failed shift** the sign is not in the picture. "Tutup", the dark and the bamboo blind have the place. The next try starts with three cloths.

### 8. Closing time

A bamboo blind comes down over the upper third of the window, as the shutter does in World 5, and the view outside becomes evening. Each city file has its own evening view. The lamp is the same in all four.

### 9. The profit report

- **The view of the shift, at the counter.** The camera does not move, so the number panel stays where it is.
- **Nobody changes places.** Nenek takes her one step forward, as when she helps. The child stands beside her, next to the number panel.
- **The card with the numbers** stands where the customer stood.
- **At 640 x 360 her bubble is over her head**, because only about 100 px are free between the card and her. The report has no clock and no counter at the top, so there is room. At 844 x 390 the bubble is beside her, as in the mockup.
- The belt and the bag are gone. The results come after the report.

### 10. What 6-1 to 6-4 show before the map exists

`/dev/shift` ends in the result screens, and some of their parts belong to later issues.

| Part | Until then | Final in |
|---|---|---|
| Lid of the jar | Batik brown from the start. #109 adds the color to `AwningColor` | #138 |
| Shop after a passed and a failed shift | The real city, with the bamboo blind | #109 to #112 |
| "Tutup" | The sign of the first warung | #115 |
| Nenek's tips after 2 stars and after a failed shift | Those of the first warung, which are true everywhere | #115 |
| Music | That of the hypermarket | #118 |
| Badge | None. `/dev/shift` has no save | #115, #138 |

## The size of the issues

#106 and #107 are each more than two days, so each becomes two. World 5 had one place and one set of people and goods in as many issues, and World 6 has four places.

| Issue | What it has | Waits for |
|---|---|---|
| #107 | The five customers, their faces, what they carry, one-handed waves, up to five notes | #137 |
| New: goods and marks | Pictures of the eight goods, both key rings and the box, and the marks of the page | #137 |
| #106 | The shared shop, closing time, Bandung with its floor, and the limits | The goods, for its shelves |
| New: three cities | Yogyakarta, Bali, Jakarta, their floors, and the sign with its cloths | #106 |

#109 then waits for #103, #107, the goods and #106. #110, #111 and #112 also wait for the three cities, and so do #108 and #135.

Other changes to issues:

- **#109** adds the four entries of answer 1, the list of the service worker, the brown lid, and the gap of 6 px.
- **#112** gets the sign in two rows, with answer 7.
- **#114** gets the place of the card and the bubble from answer 9.
- **#115** calls `fetchAhead` with a stage.
- **#138** no longer has to add the color of the lid.

## The order of the work

| Part | Issues | What there is to see |
|---|---|---|
| 1. Rules | #103, #104, #105 | Nothing. They do not wait for this plan |
| 2. Customers and goods | #107, goods and marks | Pictures, and `/dev/art` |
| 3. Shops | #106, three cities | Pictures of each city by day and at closing time |
| 4. Shifts | #109, #110, #111, #112 | `/dev/shift?stage=6-1` to `6-4` |
| 5. Help, report, map, scenes, ending, music, playtest | #113 to #119, #108, #134, #135, #138 | From the hypermarket map to the ending |

## What can go wrong

- **A model file of Worlds 1 to 5 changes by accident.** An export is never the same byte for byte. Every art issue checks with git that the old files are untouched.
- **Old saves:** nothing changes in them. World 6 is not in `WORLDS` of `progress.ts` before #115, so no child can reach it early.
- **An older version of the game** reads a save with World 6 stars and keeps them, as with World 5 (`isSavedStageId`).
- **A phone runs out of memory.** World 6 needs about 7 MB more than World 5. If that is too much, the older customers of a stage can be left out first.
- **The change from one city to the next is slow.** The files are on the phone, but the shop is built again. Nobody has measured this on a phone.
- **The first download grows** by World 6 code. Its rules register themselves, as in World 5, and each commit checks what is left for 1-1 and 3-1.

## Where the documents do not agree

- The mockup and the design system show the sign of 6-4 in one row. See answer 7.
- The design system says one cloth falls for each customer served. The system design lets two customers pass the stage. See answer 7.
- The mockup's gap in 6-2 puts a batik shirt of 100 into the scanner. See answer 6.
- Bli Selancar's board stands beside him in the mockup. Here he carries it on his back.
- The handoff says that the service worker pairs people and place by name. World 6 is the exception.
- The handoff still says to work on the branch `3d-warung`. The work is on `master`.

## Not in this plan

Co-op for World 6, a 2D version, new prices, the pictures of the map, the badge and the ending, and the words of the scenes.

## Risks

No cheap phone has run any 3D world, and World 6 needs a little more memory than World 5. The owner sees the look of a city only when its pictures are made. If the owner does not like Bandung, the other three change with it, so its pictures come first.
