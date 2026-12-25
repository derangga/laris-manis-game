# Warung look 3: handoff

Read this first when you continue the new 3D look. Written on 2026-12-25.

## Where we are

- The game has a finished 3D shift behind `?look=3d` on branch `3d-warung`. It copies the 2D drawing. The plan for it is in `docs/3d-roadmap.md`. Its base is `44d3044` on `master`.
- The owner saw it and asked for something much better, with Story of Seasons: Grand Bazaar as the reference: a raised camera, whole characters, a village around the stall, textures, real light and shadow. We use our own Indonesian characters and places and copy none of their art.
- Look 3 is the answer. The owner saw the video on 2026-12-25 and loves it. It exists only in Blender. The game does not use it yet.

## Next step

Build a lighter version of stage 1-2 in the game with this look, so the owner can try it on a real phone before we do the rest.

What that needs, as far as we know today:

1. **Fewer triangles.** The scene has 826,835 with its outlines, and the eight people are 387,712 of those. The current game scene has 52,000. Grass, ground, trees and people can all lose a lot.
2. **Renderer.** `packages/renderer/src/3d` has no textures, no shadow map, no toon light and cannot bend a mesh with a skeleton. The look needs all four. Outlines need a cheaper way than a second copy of the mesh.
3. **Model file.** `scripts/pack-model.ts` packs the current model. It needs texture coordinates, bone weights and movements.
4. **Two cameras.** `Look_Wide` while customers arrive, `Look_Count` while the child counts. The camera stays still while the child counts.
5. **Game buttons.** Tags go on the front of the counter, under each item. `scripts/mock.mjs` shows places that worked at 844x390.

Decide with the owner:

- A new limit for the model. Today it is 204,800 bytes gzipped, and this look will not fit.
- Where the JavaScript goes. Stage 1-1 may load 102,400 bytes gzipped, and the 3D look already uses 101,284.

## Not checked

- No phone has run this look, and no phone has run the current 3D shift either.
- Merging with `master` puts the 2D JavaScript slightly over its limit.

## Small flaws to fix

- When Ibu waves in the close view, her hand goes partly off the screen.
- The boy's face is dark under his cap.
- Nenek stands outside both camera views.

## Files

| File | What it is |
|---|---|
| `../warung-look-3.blend` | The scene and the 300-frame film. Keep it next to this folder. |
| `materials.blend` | All materials. They share one shader, the node group `Toon`. |
| `skeleton.blend` | The one skeleton and the movements `Idle`, `Walk`, `Ask`, `Pay`, `Wave`, `Counter`. |
| `scripts/` | Everything that builds the three files above. |
| `../warung-look-2.blend` | The first version of this look, without skeleton. |
| `../warung.blend` | The model that the game uses today. |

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
