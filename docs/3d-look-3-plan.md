# Stage 1-2 in look 3: plan

25 December 2026. Part 1 of the task. Nothing is built yet. "Measured" means I ran it today. "Estimate" means I did not.

## Goal, today, and what we want

**Goal.** You play stage 1-2 in look 3 on a real phone and feel if it works as a game.

**Today.** Look 3 exists only in Blender. The game has a different 3D shift behind `?look=3d`, with 52,000 triangles. Its renderer (`packages/renderer/src/3d/renderer.ts`) has no textures, sun shadows, toon light or skeleton.

**What we want.** Stage 1-2 in look 3 from the first customer to the result screen. The 2D game and `?look=3d` stay as they are.

## The six answers

### 1. How light: about 75,000 triangles on screen

| Group | Now, without outlines | Target |
|---|---|---|
| People | 196,540 (8 bodies) | 4,500 each. 31,500 in the heaviest moment (7 bodies) |
| Shop: stall, goods, props, Oyen | 96,208 | 20,000 |
| Village: ground, grass, houses, trees, wall, sky | 282,033 | 23,000 |

- The other 252,030 triangles today are outlines. They leave the model (see answer 2).
- **People at 4,500 are measured.** I reduced all of them in a copy and rendered both cameras. The difference is hard to see, even in the close view.
- The ground is the easiest win: 140,000 triangles, mostly flat, become a few hundred with a painted picture on top.
- Drawing outlines and moving shadows brings the work to about 130,000 triangles per frame, 2.5 times the current 3D shift. If the phone fails, people go to 3,000 first.

### 2. How we draw it: a second renderer beside the current one

The current renderer does not change, so `?look=3d` cannot break. The new one shares only the math and camera code. The costs below are estimates until the phone test.

| Part | How | Cost on a cheap phone |
|---|---|---|
| Textures | One picture for the ground, one shared picture for the rest, 512 px faces | Low. About 20 MB of graphics memory |
| Sun shadows, still things | Drawn into a shadow picture once, when the stage loads | One lookup per pixel |
| Sun shadows, people | A second, smaller shadow picture, drawn every frame | **The highest cost:** people are drawn again, plus one more lookup per pixel |
| Toon light | The rules of the Blender node group `Toon`, as a few lines of shader | Low |
| Skeleton | 18 bones, bent on the graphics chip | Low |
| Outlines | The same mesh drawn again, slightly larger and inside out. No second copy in the file or in memory | Medium. Only for customers, Tala, Nenek, Oyen, goods and near props |

**Painted ahead of time in Blender:** stone paving, grass color, roof tiles, bricks, wood grain, and the soft dark corners. Blender computes these for every pixel today, and a phone cannot.

**What will look worse:** villagers lose their outlines, the grass has fewer blades, and the corner shading is coarser. You get both pictures of each in part 2.

### 3. Download: a new limit of 600 KB gzipped, for this model only

| Part | Size, gzipped |
|---|---|
| Five people with bones | 179 KB, measured |
| Faces and Oyen's face | 81 KB, measured |
| Shop and village shapes | 130 KB, estimate |
| Ground picture | 110 KB, estimate |
| Labels, batik, wood, movements | 50 KB, estimate |
| **Total** | **about 550 KB** |

| Connection | New, at 600 KB | Current 3D model, 140 KB |
|---|---|---|
| Slow 4G, 1.6 Mbit/s | 3.1 s | 0.7 s |
| Very slow, 0.4 Mbit/s | 12.3 s | 2.9 s |

The game waits 4 seconds for a 3D model and then starts in 2D (`LATE_MS` in `view.ts`). I keep that. So on a connection below about 1.3 Mbit/s, the first shift is 2D, and a later one is 3D once the file is on the phone. The current model keeps its 200 KB limit.

### 4. The JavaScript: its own file, loaded only for stage 1-2

- Stage 1-1 never loads it. I tested the switch in a copy with a stand-in for the new code. Stage 1-1 came to 102,193 bytes in 2D and 101,444 in `?look=3d`, both under 102,400.
- **Only 207 bytes are left in 2D**, so the switch must stay tiny. I check it with `bun run size` after each step.
- `bun run size` gets one new line: stage 1-2 in this look, limit **112 KB** (114,688 bytes). I expect about 107 KB.
- One side effect: after the first visit, the offline cache also fetches this file (about 16 KB) for players who use 2D. It already does this for the current 3D code. It does not fetch the model.

### 5. The address: `?look=village`

- The game: `/?look=village`. Only stage 1-2 is in the new look. Every other stage is 2D there.
- Straight into the stage: `/dev/shift?stage=1-2&seed=42&look=village`
- The phone test: `/dev/village`

### 6. A slow phone gets 2D, as now

The rule in `pace.ts` stays: under 40 frames per second for 5 seconds, this shift finishes in 3D and the next one is 2D. No WebGL2, a shader that fails, or a model that does not load also gives 2D. The number 40 was a guess, so I set it from your phone result.

## One real choice: how to make the shadows

- **A. Two shadow pictures, made in the game (recommended).** Sharp, adds nothing to the download, and people get darker when they walk under the awning. The cost is two lookups for each pixel.
- **B. Paint the still shadows into the textures.** One lookup less. But every surface then needs its own piece of picture, which I expect to break the 600 KB limit, and each change in Blender needs a new bake.

I would switch to B, for the ground only, if the phone test fails because of the shadows.

## What parts 2 and 3 must handle

- **Tapping at 640 x 360.** The three trays are 49 px apart there, measured. The game leaves 2 px between buttons, which gives 47 px, and the rule is 48. I move the trays about 4 cm further apart.
- **Leaving.** In the film Ibu walks away in 4.5 seconds. The game has 2.6: a 2-second goodbye and a 0.6-second walk. She will wave for a shorter time and leave earlier, inside those 2.6 seconds. The game's timing does not change.
- **Stepping up fits.** From the queue to the counter is 0.85 m, and `WALK_MS` gives 0.6 seconds.
- **The phone test runs twice**, 2 minutes for each camera, so an easy view cannot hide a slow one.

## What can go wrong

| Problem | What happens |
|---|---|
| The phone fails the test | In this order: fewer pixels, people at 3,000, shadows option B. If it still fails, I stop and tell you. |
| The browser drops the graphics | The renderer builds itself again, including pictures and shadows. |
| Old saves | No effect. A save holds nothing about drawing. |
| The approved scene | Not touched. The light one is a new file, `design/3d/warung-look-3-light.blend`. |

## Not in this plan

- Stages 1-1, 1-3 and 1-4, co-op, and a 3D result screen. The result after 1-2 stays the 2D one.
- Bimo as a model. See question 2.
- Merging with `master`, which is 10 commits ahead. The handoff says the 2D JavaScript goes over its limit then.
- Compressed texture formats. They need a decoder library.

## Questions for you

1. Are **600 KB** for the model and **112 KB** for the JavaScript of stage 1-2 fine?
2. Tala stands behind the counter also when the child plays as Bimo. Is that fine for this test? I recommend yes.
3. Which phone will you test on? A cheap Android tells us the most.
4. May I repair the Blender connection? It fails because this project's nix shell has no `uvx`. You would run these two lines, then restart Claude Code. Your Blender is open and already listening.

```sh
claude mcp remove blender -s local
claude mcp add blender -s local -e DISABLE_TELEMETRY=true -- nix shell nixpkgs#uv -c uvx mcp-for-blender
```
