# World 1 and the title in 3D: plan

25 December 2026. Nothing is built yet. "Measured" means I ran it today, in a copy outside this folder. "Estimate" means I did not.

## Goal, today, and what we want

**Goal.** A child sees the village from the title to the result of all four stages.

**Today.** Only 1-2 and 1-4 are in 3D, and only with `?look=village` (`apps/web/src/shift/view.ts`). Each shift builds its own 3D drawing and throws it away at the end (`village.ts`).

**What we want.** World 1 and the title in 3D for every player. The map, the story, the choice of a child and the badge stay 2D (since 26 December 2026 all four have the village look too, as still pictures, see `docs/3d-roadmap.md`). A phone that cannot do 3D still plays.

**I tried the hardest part first.** I put the real title and both result screens over the village, with evening light and a cheer. It works with the model we have. Two things in that sketch are still wrong: the bubble covers Nenek, and she stands too close to Tala on the title.

## The nine answers

### 1. While the model loads: a still picture of the same village

- The title shows a picture of the 3D scene at once. The logo and Main lie on top and do not wait for it.
- When 3D is ready, its first frame has the same camera and the same poses. It fades in over the picture, so nothing jumps. Then Nenek starts to move.
- The picture is about 50 to 70 KB (measured: 49 KB at 960 px wide, 68 KB at 1280 px). That is about 0.3 s on slow 4G and 1.4 s on a very slow connection. Until then the sky color is there.
- The model starts to download after the title is on the screen. For a new child it continues during the story.
- The wait of at most 4 seconds before a stage stays. **New:** a download that is too late goes on in the background, so the next stage is 3D.

I do not recommend the 2D title first and 3D after it. That is the flash you do not want.

### 2. One scene for the title, the shift and the result

- There is one canvas and one 3D drawing. It moves from screen to screen, and only the camera, the people and the light change.
- This matters because starting takes 0.04 to 0.25 s on this Mac (measured). A cheap phone needs longer, and the child would see an empty shop before each result.
- **On the map:** nothing is drawn, so 3D uses no battery there. The pictures and shapes stay in memory, about 45 MB (calculated from their sizes). The canvas shrinks to one pixel, which frees the rest.
- A stage of World 2 or later frees everything. Coming back to World 1 builds it again from the saved file.
- The title and the results draw 30 frames a second, to save battery. The shift stays as it is.

### 3. Yes, it fits in the model

| Part | Costs | How I know |
|---|---|---|
| Evening light | 0 KB. It is a change in the light, not in the model | Tried |
| The cheer, as a new movement | About 0.7 KB | Estimate, from the size of the other movements |
| A picture as wide as the whole screen | 0 KB, if we crop | Tried |

About 13 KB stay free.

**The crop is important.** The export removes everything the two shift cameras cannot see, and the title is wider than the shift. Showing more at the sides costs 49 KB, which is over the limit. A closer but still wide camera costs 14 KB, which uses up the rest. So the title and the results show the same width as the shift, and less at the top and bottom.

**If it does not fit after all,** the ground picture (71 KB) gets a lower quality. You see both pictures first.

**How the shop closes:** evening light, a warm lamp, an empty counter, and the flat "Tutup" sign of today. There is no 3D rolling door.

### 4. Stage 1-1

- Nenek stands beside Tala from the start, until the first customer has left. Then she walks back.
- Her bubble goes beside her face. The hand points at the items on their trays. Both still use the 2D places today. The hand on the money, the answer box and Oke already works.
- The check for people who walk through each other must also run with the guide on. Today it runs without.
- JavaScript: the village look needs 106,014 of its 114,688 bytes (measured), so there is room.

### 5. Stage 1-3

- **The camera stays close** from one customer to the next. The code already does this when there is no pause, and it gives the child the most time.
- **One thing looks wrong:** the customer who leaves has 0.6 s for 4.1 m, which is a sprint. I let them walk on for about 1.4 s in the drawing, while the next one is already there. The rules and times of the game do not change.
- Nobody walks through anybody in 1-1 or 1-3 with today's paths (measured, 389 and 421 moments). I check again after this change.
- Two or three items already work. The third tray stays empty.

### 6. The old look `?look=3d`: delete it

| | Cost |
|---|---|
| **Delete (recommended)** | You cannot open it any more. It stays in git, in commit `c9f647d` |
| **Keep** | About 2,000 lines and a 144 KB model that nobody plays. Each change to the shift must also work there, and its tests run every time |

The camera, the math and the slow-phone check are shared, so they stay. I leave the Blender files.

### 7. Opening 2D: `?look=2d`

- `/?look=2d` gives all of World 1 in 2D, with the 2D title and results. It lasts until you open the game without it.
- `/dev/shift?stage=1-1&seed=42&look=2d` opens one stage.
- The browser tests of 2D use the same address. New tests play the village.
- The 2D title moves to its own file, so that other players do not download it.

### 8. To the players: merge first, then build

I tried the merge in a copy. The conflicts are 6 small places in `ShiftScreen.tsx` and `scene.ts`, plus one import that git does not report.

**The merge gives us room.** `master` made the first download smaller. After it, 2D stage 1-1 has about 1,200 bytes left. Without it, 159 bytes are left, and the new title does not fit in that. My trial merge builds, but I did not test it, so the number can move a little.

1. You say yes, and I merge `master` into `3d-warung`. `master` does not change.
2. I build parts 2 to 4 here.
3. You try it on your phones.
4. You merge `3d-warung` into `master`. Nothing should conflict if `master` stood still.
5. You deploy by hand. If something is wrong, deploy the version before it. Saves are not affected.

**Build first and merge later** is possible. Then both branches change `ShiftScreen.tsx` for longer, and the limit for 2D is in the way.

### 9. From a 3D World 1 to a 2D market: add nothing

The 2D map comes between any two stages, so 3D never changes to 2D in one step. The number panel, bubbles, buttons and tags are the same in both. More would be work that we throw away when the market is 3D.

## The order of the work

| Part | What I build | What you try on your phone |
|---|---|---|
| 1 | Merge, delete the old look, 3D without a special address, `?look=2d` | 1-2 and 1-4 at the normal address, then 1-2 with `?look=2d` |
| 2 | Stages 1-1 and 1-3 | 1-1 as a new player with Nenek's guide, and a fast round of 1-3 |
| 3 | One scene, the cheer, the evening, both result screens | Pass a stage and fail a stage. Is there a gap before the result? |
| 4 | The title, its picture, loading, offline | Open it for the first time, then in airplane mode. Does it flash? |
| 5 | All checks, and the report you asked for | All of World 1, from the title |

After each part, all checks pass, and you get pictures and steps. **Do not deploy before part 4.** Until then the title is still 2D.

## What can go wrong

| Problem | What the child sees |
|---|---|
| The model is late or does not load | The title keeps its picture. The shift and its result are 2D. |
| No WebGL2, or a shader fails | The same |
| 3D is slow in a shift | That shift and its result finish in 3D. The next ones are 2D, and the title keeps its picture. |
| The phone drops the graphics | The scene builds itself again, on every screen |
| The first visit is offline | As now: the game does not open. After one visit with the model, 3D works offline. |
| Reduced motion | The camera cuts, and everybody stands still. The cheer is one still pose. |

A result always has the same look as its shift. Old saves need no change, because a save holds nothing about drawing.

**Data:** every new player now downloads about 670 KB more, also one who only looks at the title.

## Not in this plan

- Bimo in 3D. Tala stands at the counter also for a child who plays as Bimo, as in 1-2 today.
- Co-op, and the worlds after World 1
- Any change to `design/rules.md` or `docs/tech-stack.md`
- A setting for parents to turn 3D off

## Risks

- **No cheap phone has run this.** The slow-phone limit of 40 frames a second is still a guess.
- **The right side is narrow at 640 x 360.** Nenek, Tala, Oyen, the bubble and the jar share about 270 px. A test will check that no face is covered.

Still yours to do: the 2-minute phone test on a cheap Android phone, and children who compare 2D and 3D.

## Questions for you

1. May I merge `master` into `3d-warung` as the first step? I recommend yes.
2. May I delete the old look `?look=3d`? I recommend yes.
3. On a phone without 3D, may the title keep the still picture of the village, in place of the 2D title? I recommend yes. The shift there stays 2D.
4. Is the evening fine without a rolling door? I recommend yes.
