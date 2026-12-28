# Plan: feedback of 27 December

Six fixes: customers in 4-3, the walk on the map, the shop floor, the border around buttons, the running speed, and a chicken sound.

Numbers marked "measured" come from a production build in Chromium at 1512 x 945 with 2 pixels per point, or from running the project's own code. No phone was measured.

## 1. Goal

Movement that looks natural and smooth, a floor as sharp as the people on it, and no border that a child did not ask for.

## 2. Current state: the root causes

| Feedback | Root cause | Evidence |
|---|---|---|
| 4-3: a customer enters from the right | The right queue starts at `[1.9, -0.7]`, past the right edge. It was built that way on purpose, so that two people never meet in the aisle. | `enters.right` in `apps/web/src/village/minimarket-place.ts` |
| 4-3: customers come too fast | Every walk to a place takes 600 ms, for any distance. | `WALK_MS` in `shift/moments.ts`, used in `world/basket/queues.ts`. Measured averages: 6.2 m/s from the left door, 4.7 m/s from the right, 5.5 m/s from the waiting place to the front |
| Tala is not at 60 fps from 4-2 to 4-4 | She moves only when her picture changes, so that her feet do not slip. The run has 16 pictures for 2 m. | `walkAt` in `map/walk.ts`. Measured: the browser draws 60 fps, she moves **27.6 times a second**, held for 2 or 3 frames in turn. The same with a processor 6 times slower, so the cause is not load |
| The run from 1-1 to Pasar is too fast | Every trip must end within 1.9 s. This one is 18.8 m. | `BUDGET_MS` in `map/walk.ts`. Measured: **9.9 m/s, about 10 steps a second** |
| Blurry floor in a shift | One picture of 1536 x 922 covers 12 m, so 128 pixels a meter. The counter view needs up to 644 on your Mac and 371 on a phone. It is also saved at quality 72, and its painting has little fine detail. | `ground()` in `scripts/light.py`, line 326 of `scripts/export3.py`. Measured: stretched 3.9 to 5 times on the Mac, 2.3 to 2.9 times on a phone |
| Border on pause, stages and "Pasar" | It is the focus ring for people who use a keyboard. After a tap the focus stays on that button, and the next key turns the ring on: a digit of an answer, Escape, or Shift. | `:focus-visible` in `ui/parts.css`. Reproduced on pause and on a stage. With the mouse alone it never appears |
| No chicken sound | The hop is there, and nothing plays. | `react` in `map/life/life.ts` |

## 3. Desired behavior and approach

### A. Customers in 4-3 and 4-4

- Everyone comes in from the left. The customer for the right queue walks along the aisle in front of the counter. That way exists already (`AISLE`).
- The two start apart: the left one behind (`y` = 1), the right one in front (`y` = -1). By the coordinates their ways do not cross.
- A walk takes as long as its distance needs, at **1.6 m/s**:

| Walk | Now | New |
|---|---|---|
| Left door to the left front | 0.6 s | 2.3 s |
| Left door to the right front | 0.6 s, from the right | 2.7 s |
| Waiting place to the right front | 0.6 s | 2.1 s |

- A customer can be picked when **their own** walk is over. Today `ready()` waits a fixed 600 ms.
- A served customer leaves to the left through the same aisle. The new one waits out of the picture until they are gone, about 0.6 s at most by the current times.
- All worlds: the step to the counter goes from 600 to **900 ms** (2.2 to 1.5 m/s). In Worlds 2 to 5 the way in from the edge goes from 1.5 to **2.6 s** (3.1 to 1.8 m/s).

Someone who gives up in the right queue still walks out to the right. See the questions.

### B. A smooth walk on the map

- The child moves in **every** frame of the screen: 60 times a second, or 120 where the screen allows it. That is 2.2 times today's rate, or 4.3 times.
- The picture still follows the distance. To keep the feet from slipping, the walks get **twice as many pictures**: 16 to 32 for the run, 20 to 40 for the step. A foot is then at most 3 cm off, about 1 unit of the 844-wide map.
- With the speeds of part C that gives about 58 different pictures a second in the run and up to 65 in the step.

Moving every frame with today's pictures would be free, but the feet would slide up to 6 cm and jump back 27 times a second. I do not recommend it.

Cost: about 560 KB more to download for Tala and 480 KB for Bimo, estimated as twice today's files. A child downloads only their own. The decoded pictures grow from about 29 to 58 MB. This goes over the 500 KB for both that you set in the living maps task.

### C. The speed on the map

The 2 second rule goes away for far trips. A child steps at up to 1.6 m/s, and otherwise runs at 2.4 m/s up to a top speed.

| Trip | Now | Top speed 3.6 m/s (recommended) | Top speed 4.5 m/s |
|---|---|---|---|
| 1-1 to 1-2 | 1.9 s | 1.4 s | 1.4 s |
| 4-2 to 4-4 | 1.9 s | 1.9 s | 1.9 s |
| 1-1 to 1-4 | 1.9 s | 2.9 s | 2.3 s |
| 1-1 to Pasar | 1.9 s | **5.2 s** | 4.2 s |

3.6 m/s is 3.6 steps a second, close to the 4-2 to 4-4 run that you know. What would change my mind: if 5 seconds feels long in your hands, take 4.5. It is one number.

A second tap still opens the stage or the next world at once.

### D. A sharp floor

I exported the market with larger pictures and looked at them in the game. At 3072 and 4096 pixels the lines between the stones are crisp, **but the stones still look soft**. So this needs two things:

1. **More pixels:** 4096 wide for a computer or tablet, 3072 for a phone, at a higher quality.
2. **More painting:** fine grain, small cracks and chips, and a light edge on each stone or tile. This is in the Blender scripts of the five places, in our own style.

The new floors are files of their own (`ground-*.webp`), and the game uses them in place of the one inside the model. Reasons:

- `village.glb` has 4.6 KB left under its 600 KB limit, and a new one means exporting eight other models again. This way no model changes.
- A phone does not download the large one, as with the maps.
- If the file does not come, the floor of today is there.

Cost per world: 80 KB (3072) or 115 KB (4096) for the market at today's quality. More detail and quality will make it larger, so I set a limit of 250 KB for a phone and 400 KB for a computer. Graphics memory grows from 7.5 to about 30 MB on a phone and 53 MB on a computer.

**I make World 1 first, the paving in your screenshot, and show you before and after. The other four follow once you like it.**

### E. No border after a tap

The ring shows only while somebody moves through the buttons with the **Tab** key, and goes away at the next tap or click. Typing an answer, Escape and Shift no longer turn it on. This covers every button in the game.

I do not remove the ring completely: without it, a player who uses a keyboard cannot see where they are, and `e2e/accessibility.spec.ts` checks it.

### F. "Ptook!"

- A hen plays a short "ptook" as she hops, and a chick a higher, shorter "pip". The pitch differs a little each time.
- It plays when the hop starts, not at the tap, because a hen first finishes what she is doing. Tapping during the hop does not repeat it.
- It is made in code like all other sounds, so there is no file. It loads with the moving maps and does not count for stage 1-1. The sound switch turns it off.
- I make three versions for the page `/dev/sound`, and you choose by ear.

## 4. Order of work

1. E and F: small, and independent of the rest.
2. A: customers.
3. C, then B: the speeds decide how many pictures are needed.
4. D: World 1, your look, then the other four.

## 5. Tests

- **Walk:** the child moves in each frame, never faster than the top speed, and a second tap still works. The tests in `e2e/map.spec.ts` that expect 2 seconds for far trips get new times.
- **Customers:** in 4-3 and 4-4 nobody enters from the right, no walk is faster than 1.6 m/s on average, and nobody can be picked before they arrive. The present tests for "nobody walks through anybody" and "nobody jumps" must pass unchanged.
- **Ring:** none after tap and digit, tap and Escape, and pause and "Lanjut". There after Tab.
- **Sound:** one for a hop, none with the switch off or with reduced motion.
- **Floor:** a missing file leaves the old floor.
- `lint`, `typecheck`, `test`, `build`, `size` and the browser tests, in a copy of the project.

## 6. What can go wrong

- **Two people meet in the aisle of 4-3.** The most likely problem, because all walks are longer now. The present test finds it, and the new customer then waits longer outside.
- **A fast child finishes before the next customer has arrived.** With a 2.6 s way in, a walk can be cut short. It must go on from where they are, without a jump.
- **Less time to answer.** Patience runs during a walk. In 4-3 that costs about 1 of 75 seconds. I leave the game rules alone.
- **Memory on a cheap phone,** from B and D together. If a phone cannot take a picture of 3072 pixels, it keeps the floor of today.
- **2D (`?look=2d`)** shares the 900 ms step to the counter. Nothing else changes there. Its code has only 300 bytes left, and E adds a few dozen.
- **Migration:** none. Saves, stages and scores do not change.

## 7. Not covered

- How fast customers **leave** (2.5 to 3 m/s) and the crowd of a rush. You named only the coming. Tell me if they feel too fast too.
- The picture of the walking child has 152 pixels of width and the standing one 228, so she gets a little softer when she walks. Sharper ones would add another 2.25 times the memory.
- The far ground behind the shops, which has its own small picture.
- A sound for Oyen on the map.
- `design/rules.md`: you change that yourself, so I give you the new lines for "Motion" at the end.
- The frame rate on a real phone. I give you the steps to try it.

## 8. Questions

1. **Top speed:** 3.6 m/s (1-1 to Pasar in 5.2 s) or 4.5 m/s (4.2 s)? I plan 3.6.
2. **The larger download** of B, about 500 KB for each child: is that fine? Without it the walk is smooth, but the feet slide.
3. **Leaving to the right in 4-3:** may someone who gives up in the right queue still go out there? I plan yes, as it keeps the aisle free. Otherwise they go left, and the next one waits longer.
