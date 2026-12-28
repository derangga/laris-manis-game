# Plan: feedback of 28 December

Four changes: sharper pictures, people who stand on the floor, the right file for each screen, and no full screen on a computer.

Numbers marked "measured" come from the dev server in Chromium at 1512 x 860 with 2 pixels per point, from a test render outside the project, or from `bun scripts/size.ts` on the build in `apps/web/dist`. No phone or tablet was measured.

## 1. Goal

The game looks sharp on a computer, a tablet and a phone. The people look like part of the floor they stand on. "Main" on a computer only starts the game.

## 2. Current state

| Feedback | Cause | Evidence |
|---|---|---|
| The story is not HD | One file of 1440 pixels for every screen | Measured: 1440 pixels shown over 3071, so stretched 2.1 times. A phone of 844 points with 3 pixels each needs about 2530, so it is stretched there too |
| The title is not HD at first | One file of 1280 pixels, until 3D is ready | Measured: shown over 3024 |
| Bimo and Tala are soft as they walk in | Their strips have 1.25 pixels per unit of the picture | `FINE` in `scripts/story.py`. This laptop shows about 3.6 |
| 3D looks rough on a normal monitor | The canvas gets 1 pixel per point there, and 2 on Retina | `resize` in `packages/renderer/src/look3/renderer.ts`. Seen in a screenshot at 1x |
| People float over the floor | The soft dark of corners is painted into the models of things that stand still. People have only a sun shadow, which falls behind them | `vColor.a` in the shader. In a screenshot of 1-2 there is almost nothing under the skirt of Ibu |
| The child on the map floats | Their shadow is one flat grey ellipse | `.map-kid::before` in `map/map.css` |
| Full screen on a computer | Main on the title always asks for it | `App.tsx:303`. Reproduced |

The maps and the shop floors are fine. They have two sizes each, and the large map is 3376 pixels, shown over 3681.

## 3. Approach

### A. Two sizes, chosen by the pixels a screen needs

The story, the title, the choice of a child and the five badges get two files each, as the maps have:

| File | Width | Who gets it |
|---|---|---|
| `story-1.webp` | 2532 | A phone, and a 1920 monitor with 1 pixel per point. Kept offline on every device |
| `story-1-large.webp` | 3376 | A Retina laptop, a large tablet |

- The browser chooses through `srcset` and `sizes`, before it downloads. The helper in `map/VillageMap.tsx` moves to a shared file, and all of these use it. Preloading uses it too, or a device would download both sizes.
- The service worker needs no change. It keeps files named `-large` only on a device that asked for one. If the large file is missing offline, the small one is shown, as on the map.
- The pictures are rendered again from the Blender scripts, not enlarged. A test render of story picture 2 at 3376 pixels took 9 seconds.
- **The shut eyes are made again too.** They are pieces cut from these pictures, so old ones would make a face blurry at each blink. The size of a piece is in `storykit.py` and in `ui/VillagePicture.tsx`, and both change together.
- The two cards of the choice and Nenek on her cards get about 1.75 times the pixels, in one size.
- The strips of Bimo and Tala go from 1.25 to 2 pixels per unit, in one size. The sharp picture takes over once they stand, as now. Added on 28 December, after you saw it: stopping and waving had 30 pictures per second, and the walk 60. All of it now has 60, and the wave starts and ends softly.
- For the small pictures (breads, basket, deals), I measure each at the three screens of section 6 and make again those that are stretched more than 1.1 times.

Measured for story picture 2, which is 74 KB today:

| Width | Quality 45 | Quality 60 (chosen) | Quality 75 |
|---|---|---|---|
| 2532 | 154 KB | **177 KB** | 207 KB |
| 3376 | 208 KB | **240 KB** | 281 KB |

### B. A soft dark under every person

This is the missing ambient occlusion. For moving people it is called a contact shadow.

- After the floor, the renderer draws a small flat patch under each person: one wide and light under the body, and one small and dark under each foot. A foot that lifts in a walk loses its dark.
- The place comes from the foot bones, which `pointOn` in `look3/moves.ts` already gives. Nothing changes in the models or in the code of the five worlds.
- The color is the one that the still things have, so people and shop match.
- It also works for a slow phone, which has no moving sun shadows today. There it helps most.
- On the map, the ellipse becomes a soft dark under the feet. CSS only. A sun shadow to the right, as the hens have, was tried and taken out, because it lay over the button of a stage.
- In story picture 1, the same soft dark is added to the shadow layers that `story.py` makes.

I considered real screen-space ambient occlusion and do not recommend it. It needs the whole picture drawn into a depth texture and blurred in every frame, which is heavy for a cheap phone, and it adds grey to the flat colors of this style.

### C. 3D on a normal monitor

A screen with 1 pixel per point draws the canvas with 2, as Retina does, and the browser makes it smaller. `groundFile()` counts the same way, so such a screen also gets the large floor.

The cost is 4 times the pixels. If that is slow, the game first goes back to today's 1 pixel, and only after that counts the device as slow. Without this step, an older computer could lose 3D.

### D. Full screen

| Device | Main on the title | Held or shaped upright |
|---|---|---|
| Computer | Starts the game | "Lebarkan jendela untuk main" (widen the window to play), without a button. It goes away once the window is wide |
| Phone or tablet, landscape | Starts the game | |
| Phone or tablet, portrait | Covered by the turn-phone screen | As now: Main goes full screen and locks landscape. An iPhone draws the game sideways |

- The call at `App.tsx:303` is deleted. The one at `App.tsx:399` stays.
- A phone or tablet is a device whose main pointer is a finger: `(pointer: coarse)`. Window size alone cannot tell a small window from a phone.
- The new sentence goes through the copy rules for Indonesian before it is added.

### E. Smoother shapes, after you have seen A to D

The bushes, the palm and banana leaves, and the round plates are visibly made of flat pieces. New pixels show that more clearly.

1. First in the still pictures: story, choice, badges and maps. They have no size limit for shapes.
2. Then in the 3D models. `village.glb` has 4.5 KB left under its limit of 600 KB, and a new one means exporting the eight others again. I come back with pictures and the new size before I do that.

## 4. Order

1. D, full screen. Small and on its own.
2. B and C, in the renderer. I show you World 1 before and after.
3. A, story picture 1 first. Then all others.
4. **Stop. You look at it on your devices.**
5. E.

Nothing is committed until you say so.

## 5. Failure modes and compatibility

- **Saves:** none are touched.
- **The code limit:** stage 1-1 in 2D has 39 bytes left of 100 KB (measured), and A and D need more. I take unused code out first. That was enough, so no code limit changed. 1-1 in 2D now has 10 bytes left, and 3-1 in 3D has 140.
- **First visit:** every device downloads about 2.6 MB more in the background, as the service worker keeps the small size of all pictures for offline play. Measured: 1.6 MB before, 4.2 MB now. A computer also gets the large pictures it shows, 185 to 305 KB each. The loading screen waits only for the title picture, which was 69 KB and is now 217 KB, or 305 KB for the large one.
- **Memory:** the strip of one child takes 56 MB decoded, up from 16, and both are in the story at once. No side is over 4096 pixels, which some phones cannot hold in one piece. The walk on the map already takes 58 MB. If a phone has trouble, the strips go back to 1.25.
- **An old version offline:** the service worker replaces files by their hash, as at every update.
- **A patch that flickers in the floor:** it lies a few millimeters above and does not write depth. I check all five floors.
- **A phone that loses the graphics:** the patch is built in `build()` with the rest, so it comes back too.

## 6. How it is checked

- A new e2e test on three screens: phone 844 x 390 at 3x, tablet 1180 x 820 at 2x, computer 1512 x 860 at 2x. No large picture is stretched more than 1.1 times, and only one size of each is downloaded.
- `turn.spec.ts` changes: Main in landscape asks for full screen 0 times, and upright on a phone 1 time. A new test without touch: Main asks 0 times, and a tall window shows the new sentence.
- `look-village.spec.ts` changes for the canvas size at 1x.
- A unit test for the patches: under each foot, lighter when the foot is up, none for things without feet.
- `story.spec.ts` checks that no words cover a face.
- Screenshots of all five worlds before and after, then lint, types, all tests and `bun run size`. `size.ts` gets limits for the new pictures.
- The portrait rules in `docs/system-design.md`, `docs/tech-stack.md` section 8 and the README of the 3D look are updated.

## 7. Not covered

- **The installed app.** `manifest.webmanifest` says `display: fullscreen`, so the game from the Home Screen still opens full screen.
- **The goods on the counter.** They get no contact shadow. The egg could use one, and the same patch would work there.
- **Monitors above 3376 pixels**, such as 4K and 5K. Pictures are still a little stretched there. A third size would fix it.
- **Pictures for sharing, icons and the 2D look** (`?look=2d`), which is drawn and already sharp at any size.
- **`flake.nix`**, which you changed before this session.

## 8. Risks and open questions

- No real phone or tablet has been tested. Please try the build on yours at step 4, most of all on a cheap Android phone.
- Some tablets with a trackpad may report a mouse as the main pointer. They would see "widen the window" when upright, and turning them still works.
- There are no open questions. You decided the order of the shapes and the full screen on 28 December.
