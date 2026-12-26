# Warung look 3: handoff

Read this first when you continue the new 3D look. Written on 2026-12-25.

## Where we are

- The first 3D shift copied the 2D drawing. It is deleted, and commit `c9f647d` still has it. The plan for 3D is in `docs/3d-roadmap.md`.
- The owner saw it and asked for something much better, with Story of Seasons: Grand Bazaar as the reference: a raised camera, whole characters, a village around the stall, textures, real light and shadow. We use our own Indonesian characters and places and copy none of their art.
- Look 3 is the answer. The owner saw the video on 2026-12-25 and loves it.
- Worlds 1 and 2 open in it for every player, and `?look=2d` in the address shows them in 2D. Worlds 3 and 4 are 2D. The plans are `docs/3d-world-1-plan.md` and `docs/3d-world-2-plan.md`, the code is `apps/web/src/village` and `packages/renderer/src/look3`.
- The model has a limit of 600 KB gzipped, and the JavaScript for a stage in it has 112 KB. `bun run size` checks both.
- The market has a model of its own, `apps/web/src/world/market.glb`, with a limit of 560 KB. It holds only what is new, and borrows the skeleton, the movements, the people of World 1 and most pictures from `village.glb`. So a new village model needs a new market model too.
- The owner tried the phone test (`/dev/village`) and the game on a Poco F4 on 2026-12-25 and said everything is good. No numbers were written down, and no cheap phone has run it.

## Differences from the film

- The game uses its own ways and times, in `apps/web/src/village/places.ts` and `things.ts`, because a customer walks in within 0.6 s.
- Customers leave to the left, and the camera is back in the wide view when they wave, so no hand goes off the screen.
- Nenek stands behind Tala and comes forward after a wrong total. In the market Nenek stands on the customer's side of Tala, so that the tails of her bubbles end at her.
- The boy's face is lighter under his cap.

## Files

| File | What it is |
|---|---|
| `../warung-look-3.blend` | The scene and the 300-frame film. Keep it next to this folder. |
| `../warung-look-3-light.blend` | The same scene with 102,000 triangles, made by `scripts/light.py`. The game's model comes from it. |
| `materials.blend` | All materials. They share one shader, the node group `Toon`. |
| `skeleton.blend` | The one skeleton and the movements `Idle`, `Walk`, `Ask`, `Pay`, `Wave`, `Counter`. |
| `scripts/` | Everything that builds the three files above. |
| `scripts/stage.py` | Adds what the game needs to the light scene: egg, bag, note, wider trays, a place for Nenek, and the movement `Cheer` of the result. Run it after `light.py` and before `export3.py`. |
| `scripts/walks.ts`, `scripts/hits_game.py` | Check that nobody walks through anything in the game, at the title or at its results. The first lines of `walks.ts` have the commands. |
| `scripts/title.mjs` | Makes `apps/web/src/title/village.webp`, the still picture that the title shows until 3D is ready. Run it after a new model. Its first lines have the commands. |
| `scripts/map.py` | Makes the World 1 map in `apps/web/src/map`: `warung.webp`, both children standing, and `road.json`, the way they walk. Its first lines have the command. The circles of the stages are in `apps/web/src/map/spots.ts`; a stage that moves needs both. |
| `scripts/story.py` | Makes the still pictures of the game: the four of the story, the choice of a child, the badge of World 1 and Nenek on her cards, with the shut eyes of everyone in them. In the first one Bimo and Tala walk in and wave, from a strip of pictures each (`Coming.tsx`). They go to `opening`, `title`, `badge` and `ui` in `apps/web/src`. Its first lines have the command. The places of the words are in `OpeningScreen.tsx`; a person who moves may need new ones, and `e2e/story.spec.ts` tells you if words cover a face. |
| `scripts/export3.py` | Writes `apps/web/src/world/village.glb` from the light scene. Its first lines have the command. |
| `../market-look.blend` | The market with its five new customers and its goods, to look around in. The game does not use it. |
| `scripts/market3.py` | Builds the stall, the street, the goods and the two notes of the market. |
| `scripts/marketpeople3.py` | Builds the five new customers: Ojek, Koki, Tante, Kakek and Adik. |
| `scripts/marketcast.py`, `scripts/marketshot.py` | Make pictures of those five in a row, and of the stall. |
| `scripts/marketexport.py` | Builds the market and writes `apps/web/src/world/market.glb`, with `export3.py`. |
| `scripts/marketmap.py`, `scripts/mapkit.py` | Make the World 2 map in `apps/web/src/map`, and the walk of both children for both maps, with 40 pictures a round. `mapkit.py` is what it shares with `map.py`. The circles of the stages are in `apps/web/src/world/market-map.ts`. |
| `scripts/marketbadge.py`, `scripts/storykit.py` | Make the badge picture of World 2 with its shut eyes in `apps/web/src/badge`. `storykit.py` is what it shares with `story.py`. |
| `../warung-look-2.blend` | The first version of this look, without skeleton. |
| `../warung.blend` | The model of the first 3D shift. The game does not use it any more. |

A person's face is the number `mood` on its body: 0 calm, 1 happy, 2 sad, 3 blink. `Villager_1` to `Villager_3` are the bodies of Ibu, Kid and Bapak with other materials.

## Rebuild

Run from this folder. The output goes to the folder after `--`. `final.py` stops if a scene is already there, so changes made by hand are never overwritten.

```sh
B=/Applications/Blender.app/Contents/MacOS/Blender
node scripts/faces3.mjs                                                        # draws the textures
$B -b --factory-startup -P scripts/final.py -- /tmp/look                       # builds the scene
$B -b --factory-startup /tmp/look/warung-look-3.blend -P scripts/part.py -- /tmp/look 1 75   # film frames 1 to 75
$B -b --factory-startup /tmp/look/warung-look-3.blend -P scripts/cast.py -- /tmp/look        # everyone in a row
$B -b --factory-startup /tmp/look/warung-look-3.blend -P scripts/hits.py      # who walks through what
```

The game's model comes from a lighter copy of the scene. Run from this folder:

```sh
$B -b --factory-startup ../warung-look-3.blend -P scripts/light.py             # writes the lighter copy
$B -b --factory-startup ../warung-look-3-light.blend -P scripts/stage.py       # adds what the game needs
$B -b --factory-startup ../warung-look-3-light.blend -P scripts/export3.py -- ../../../apps/web/src/world/village.glb
```

The market comes from its scripts alone, without a scene file. Its first command needs `village.glb`:

```sh
$B -b --factory-startup -P scripts/marketexport.py -- ../../../apps/web/src/world/market.glb
$B -b --factory-startup -P scripts/marketmap.py -- /tmp/pasar ../../../apps/web/src/map
$B -b --factory-startup -P scripts/marketbadge.py -- /tmp/pasar ../../../apps/web/src/badge
```

After a new `village.glb`, run `title.mjs`, or the title jumps when 3D arrives. A browser test, "3D comes to the title without a jump", fails if you forget.

Run `hits.py` after you move a person, a tree or anything else on the ground. Only Tala touching the counter (`plank.002`, `base`) is fine.

Rendering the film in four parts at once takes about a minute.

The scripts load each other in this order: `kit3` (shader and shapes), `people3`, `rig` (skeleton and movements), `village3`, `scene3`, `film`, `run3`, `final`.

## The owner's rules for this work

- Commit only when the owner says so.
- Work on branch `3d-warung` in this folder. Other sessions use the other folders of this project.
- No paid tools and no downloaded models.
- No three.js or other 3D library. No FBX: the game uses `.glb`.
- `design/rules.md` and `docs/tech-stack.md` still say flat 2.5D. The owner updates them.
- The owner is new to Blender. Say exactly where to click.
