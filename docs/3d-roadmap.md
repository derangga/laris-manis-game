# Laris Manis: 3D roadmap

Draft 1, 25 December 2026. This is the plan for finding out if the game should become 3D, and for building it if the answer is yes. 3D is not chosen yet, so `design/rules.md` and `docs/tech-stack.md` still say 2D.

## The plan on one page

| Step | What happens | Who | Size | Go on when |
|---|---|---|---|---|
| 1. Phone test | Measure the test page on a cheap phone | You, after a small change by Claude | S | It passes the same test as the 2D renderer |
| 2. One real order | One sum can be played in 3D on the test page | Claude builds, you judge the look | M | It fits a 640 x 360 screen and you like it |
| 3. Children compare | Children play the same sums in 2D and 3D | You | M | 3D is not harder, and most children choose it |
| **Decision** | **3D or 2D, written down** | **You** | | |
| 4. Foundation | The 3D code and models get ready for the real game | Claude | L | Stage 1-1 stays within 100 KB of JavaScript |
| 5. World 1 models | The other customers, Nenek, faces, money and bag | Claude in Blender, you review | L | You approve each group |
| 6. World 1 in the game | Stages 1-1 to 1-4 play in 3D | Claude, then you on phones | L | The checks of #46 pass again |
| 7. The other worlds | One world at a time, starting with the market | Both | L each | Each world passes step 6 |

Steps 1 to 3 are cheap, and any of them can end the experiment. Nothing in the real game changes before the decision.

### Where we are, 27 December 2026

The look changed to "look 3", the village. Its first plan is [3d-look-3-plan.md](3d-look-3-plan.md), and the plan for all of World 1 is [3d-world-1-plan.md](3d-world-1-plan.md). The limits are 600 KB for the model and 112 KB for the JavaScript of stage 1-1.

World 2, the market, is in the same look since 26 December 2026. Its plan is [3d-world-2-plan.md](3d-world-2-plan.md). Its model has a limit of 560 KB. The JavaScript of stage 2-1 has 144 KB in 2D and 140 KB in 3D.

Worlds 3 and 4, the bakery and the minimarket, are built in the same look since 26 December 2026, so every world that children can play is now in 3D. Their plans are [3d-world-3-plan.md](3d-world-3-plan.md) and [3d-world-4-plan.md](3d-world-4-plan.md). Claude made the choices in them. The owner approved the new limits on 26 December 2026 and the choices on 27 December 2026.

World 5, the hypermarket, is built since 27 December 2026, and it exists only in the village look. Its plan is [3d-world-5-plan.md](3d-world-5-plan.md). A slow phone does not get a 2D shift there, but the same 3D without outlines and moving shadows. The owner approved Claude's recommendations in advance, and has not seen the result yet.

World 6, the four branches, has a plan since 29 December 2026: [3d-world-6-plan.md](3d-world-6-plan.md). Like World 5 it exists only in the village look. It is built and open since #115, and has its scenes, its ending and its own sounds. Nobody has listened to the sounds yet.

| Step | State in the village look |
|---|---|
| 1. Phone test | Good on a Poco F4, by your own judgement, without a number. **Open:** a cheap phone. The Poco F4 has a fast chip (Snapdragon 870), so it does not show how a cheap one does. |
| 2. One real order | **Done.** Stages 1-1 to 1-4 are in 3D for every player, `?look=2d` shows them in 2D, and five items fit at 640 x 360. You played 1-2 and said 3D is more fun. |
| 3. Children compare | Not done. Still useful, because nobody knows yet if 3D helps children count. |
| Decision | **3D for World 1**, for every player, and the title screen too. The owner chose this on 25 December 2026, before step 3. |
| 4 to 6 | **Built for World 1:** the title, stages 1-1 to 1-4 and both result screens. All World 1 people, faces, money and bag exist. **Open:** a frame rate from a cheap phone, and the phone and tablet checks of #46 on 3D. |
| 7. The other worlds | **World 2 is built:** the map, stages 2-1 to 2-4, both results and the badge. **Worlds 3 and 4 are built** in the same way, with packing, the wedding, the two queues and the holiday evening. **World 5 is built** straight in 3D, with discounts, the rush and the midnight sale. **World 6 is built** straight in 3D: the four branches, the profit report, the map and the badge. **Open:** your look at Worlds 5 and 6, their scenes and ending too, your test of Worlds 2 to 6 on a phone, and your ear on the sounds of World 6. |

## 1. Goal, today, and what we want

**Goal.** Know if 3D makes the game better for children of 7 to 10 before we pay for all of it.

**Today.** `/dev/warung-3d` shows the warung with four items, Ibu, Oyen and two camera views (commit `4eef0af`). It has no sums. We know:

- It looks good, and the new code is 6.3 KB gzipped.
- The model is 228 KB gzipped, with one of the three customers.
- Stage 1-1 uses 101,904 of its 102,400 bytes of JavaScript, so 496 bytes are left.
- It runs at 60 fps on an M4 Mac. No phone has been measured.
- In view 1 there is no room for price tags. In view 2 Ibu's face is out of the picture.

**What we want at the end.** The shift, where the child serves customers, is in 3D. The rules, sums, saves and number panel stay as they are.

## 2. The approach

### Only the shift becomes 3D

The maps and the badges of Worlds 1 to 6, the story, the choice of a child and Nenek on her cards are still pictures of the village, made in Blender (`map.py`, `story.py`, and a map and a badge script for each later world in `design/3d/warung-look-3/scripts`). In Worlds 3 to 5 the bread, the trays, the goods on the belt and the scanner are pictures from Blender too, because a child taps them on the page. The medals of the badges, and everything else in the dialogs, stay flat drawings. They are SVG in the page (`apps/web/src/art/Art.tsx`). None of them uses the renderer. The shift is the only screen of the game that draws with WebGL (`apps/web/src/shift/ShiftScreen.tsx`).

This keeps the work to what the camera can improve.

**One exception, decided on 25 December 2026:** both result screens, passed and not passed, become 3D too. After a 3D shift, the 2D shop on the result screen looks unfinished. Step 6 builds them. The title screen gets the village behind it too.

**A second one, decided on 26 December 2026:** the map of World 1 is a picture made in Blender, and the child walks to a stage that has just opened. It is still not drawn with WebGL: the child is a row of small pictures (`apps/web/src/map/VillageMap.tsx`). The maps of Worlds 2 to 5 work the same way.

### Three camera views, and the camera rests while the child counts

| Moment | View |
|---|---|
| A customer walks in | Customer, as view 1 now |
| Tapping items and typing the total | **Work view, new:** Ibu's face and all items, with room for tags under them |
| The customer pays | Leaning to the money |

The work view starts from the picture halfway between the two views of today, which already shows both. The camera moves only between these moments, never during a sum.

A move must also be short. The game gives a customer 900 ms to walk in (`WALK_MS` in `moments.ts`), and 1-3 has no pause between customers. On the test page Ibu takes 2.3 seconds, so this becomes much faster.

### The game rules do not change

`packages/game` knows nothing about drawing, so the sums, patience, stars and saves work the same in both styles. World 1 in 3D replaces `createScene` in `apps/web/src/shift/scene.ts`, and the shift screen keeps its number panel, bubbles and buttons.

## 3. The steps

### Step 1: phone test

- Claude adds the 2-minute test of `/dev/renderer` to `/dev/warung-3d`. It gives a report to copy, so nobody has to watch a number.
- You run it with `bun run phone-test` on a cheap Android phone and, if you can, an older iPhone.
- **Pass:** 58 fps or more on average, and 95% of the frames under 20 ms. This is the rule in `measure.ts`.
- **If it fails:** draw fewer pixels, then use simpler models, and test once more. If it fails again, stop. 3D could then still be used for the opening, where nobody has to tap fast.

### Step 2: one real order

- The work view, price tags, Ibu's bubble, and the number panel of the game
- One order of 1-2 from start to finish: tap the items, type the total, Ibu pays and waves
- An order of five items, as in 1-4, to see if it fits
- Paler houses, so Ibu stands out (`design/rules.md`: colors get paler farther away)
- **Done when:** at 640 x 360 and 844 x 390 every item is at least 48 px to tap, no tag covers an item, and you like how it looks

### Step 3: children compare

- 4 to 6 children of 7 to 10. Use other children than in the World 1 playtest (#47), because that test needs children who have never seen the game.
- Each child plays the same number of sums in both styles. Half start with 2D and half with 3D, because the second one is always easier.
- Write down totals right on the first try, the time for each sum, and which one the child picks when you ask "Mau main yang mana lagi?"
- **Pass:** first tries are about as good in 3D as in 2D, and at least two of three children pick 3D
- So few children show large problems, not exact numbers.

### The decision

Write the answer in this document with the reason.

- **3D:** change rule 1 in `design/rules.md`, section 6 of `docs/tech-stack.md`, and the art issues in section 6 below. Then start step 4.
- **2D:** delete the two experiment folders and close this plan.

### Step 4: foundation

1. Measure first how much JavaScript a 3D stage 1-1 needs. The 2D drawings and renderer would no longer load on phones that show 3D, which frees some room. Nobody has measured how much.
2. Store the models in fewer bytes, with small whole numbers in place of long decimals. Halving the size is my estimate, not a result.
3. Set a size limit for models and check it in `bun run size`. I propose 200 KB gzipped for each world, to confirm after point 2.
4. Move the 3D renderer from the test page to `packages/renderer`.
5. Turn the export from Blender into one script, so that each model is made the same way.
6. Keep 2D as the fallback (option A in section 4).
7. Teach `apps/web/service-worker.ts` which world a model belongs to. It sorts only JavaScript files by world today, so the models of all worlds would download on the first visit.

### Step 5: World 1 models

You review each group in Blender before the next one starts, as with the first scene.

| Group | Models |
|---|---|
| Customers | The school boy and Bapak, with Ibu's joints |
| Faces | Calm, sad and happy for all three, and blinking |
| Paying | The note, the money pile, the bag, and an arm that holds out money |
| Help | Nenek, who comes in after wrong totals and in the guide |

### Step 6: World 1 in the game

- Stages 1-1 to 1-4 in 3D, first only with `?look=3d` in the address
- Two customers waiting in the queue, the guided first customer, Nenek's help, pause, and no-timer mode
- **Both result screens in 3D**, starting with stage 1-2. Passed: Nenek cheers in the village, with Tala and Oyen. Not passed: the shop closes in evening light. The board, stars, text, buttons and savings jar stay flat on top, so they are easy to read and tap. This needs one new movement, the cheer.
- Reduced motion: the camera cuts, and everything else stands still
- The end-to-end tests run in both styles
- The phone and tablet checks of #46 again, on 3D
- **Done when:** those checks pass, and 3D becomes the normal style of World 1

### Step 7: the other worlds

The market comes first, then the bakery. Both exist in 2D and are made again as models. Worlds 4 to 6 have no shift drawings in the code yet, so they go straight to 3D.

Children go from one world to the next, so do not release a 3D World 1 beside a 2D World 2 to the public. Until all open worlds are 3D, the public version stays 2D.

**Changed on 25 December 2026:** the owner wants World 1 in 3D for everyone right away, and accepts that the worlds after it are still 2D.

## 4. Choices

### Phones that are too slow for 3D

- **A. Keep 2D as a fallback (recommended).** A world can have a 3D scene, a 2D scene or both, and a slow phone gets 2D. The cost: new things must be drawn twice for as long as both exist.
- **B. 3D only.** One style to draw. The cost: a child with a slow phone gets a slow game, or none.

What would change my mind: if step 1 passes easily on a really cheap phone, B is less work and good enough.

### Where the tags and bubbles go

- **A. Follow the resting view (recommended).** The game works out once for each view where the items are on screen, and puts the tags there. During a camera move the tags are hidden. The `project` function in `camera.ts` already does this math.
- **B. Follow every frame.** Tags stay on the items while the camera moves. The cost: the page moves many elements 60 times a second, and children try to read moving numbers.

What would change my mind: if you want the child to turn the camera freely. That needs B.

## 5. What can go wrong

| Problem | What happens |
|---|---|
| The model does not download | The shift shows 2D. After the first visit the model is saved on the phone, like the other files, so it also works offline. |
| The browser drops the graphics | The 3D renderer builds itself again. Tested in Chromium and WebKit. |
| No WebGL2 | The same message as today. The 2D shift needs WebGL2 too. |
| The first visit is slow | The model is larger than all the JavaScript of 1-1. Step 4 sets a limit, and the shift can start in 2D if the model is late. |
| Old saves | No effect. Nothing in a save is about drawing. |

## 6. What this means for the open issues

If we choose 3D, the shift drawings of Worlds 4 to 6 would be made twice.

- **Wait until the decision:** #80, #92, #106 and #107, the shift art of Worlds 4 to 6
- **Go on as planned:** the rules (#77 to #79, #90, #91, #103 to #105), the sounds, and the map, result and badge art (#81, #93, #108), which stay 2D
- **Finish in 2D:** the bakery (#71, #72 and #74)
- **Do not wait for 3D:** the World 1 playtest (#47). It tells us if children enjoy the game at all, and that matters more than the style.

## 7. Not in this plan

- Co-op screens in 3D. They have the same shop, so look at them after step 6.
- The ending of World 6 is in the look of the village, as every scene before it: its pictures are made (#108), and the game plays it (#116).
- Bimo and Tala as models. They are never in a solo shift.
- A camera that the child can turn, real shadows, image textures, and WebGPU
- Bought or generated models

## 8. Risks and questions

- **3D may not help with sums.** It can be prettier and still distract. Step 3 is there to find out, so please do not skip it.
- **The work grows with each world.** Every world has its own shop, items and customers. I expect the models to take longer than the code.
- **Room in the model.** The village model has about 14 KB left of its 600 KB. The cheer took about 0.3 KB of it. The evening light is a change in the shader and takes none.

Questions for you:

1. Which phones can you test on? The plan needs at least one cheap Android phone.
2. Can you find 4 to 6 children who will not be in the World 1 playtest?
3. Is it fine to pause #80, #92, #106 and #107 until the decision?
