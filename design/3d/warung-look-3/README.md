# Warung look 3: handoff

Read this first when you continue the new 3D look. Written on 2026-12-25.

## Where we are

- The first 3D shift copied the 2D drawing. It is deleted, and commit `c9f647d` still has it.
- The owner saw it and asked for something much better, with Story of Seasons: Grand Bazaar as the reference: a raised camera, whole characters, a village around the stall, textures, real light and shadow. We use our own Indonesian characters and places and copy none of their art.
- Look 3 is the answer. The owner saw the video on 2026-12-25 and loves it.
- All six worlds open in it for every player. A slow phone gets every world lighter, without outlines and moving shadows. The code is `apps/web/src/village` and `packages/renderer/src/look3`.
- The game reads the models in `apps/web/src/world` as chains. Each file holds only what is new and borrows the rest from those before it: `village.ts` (`WORLDS`) names the chains, `scripts/ownkit.py` has the rules.

| World | Files, in order |
|---|---|
| 1 | `village` |
| 2 | `village`, `market-people`, `market` |
| 3 | `village`, `market-people`, `bakery-people`, `bakery` |
| 4 | `village`, `market-people`, `bakery-people`, `minimarket-people`, `minimarket` |
| 5 | `village`, `market-people`, `bakery-people`, `minimarket-people`, `hypermarket-people`, `hypermarket` |

World 6 has so far the file of its first five customers, `branch-people`, which follows `hypermarket-people`, and the shops of its four cities, `bandung`, `yogya`, `bali`, `jakarta`, which follow `branch-people`. A file of a city holds the shared shop and that city alone, so a shift loads only its own. `village.ts` does not name them yet.

`bimo.glb`, the boy behind the counter, is in no chain. It borrows from `village.glb` alone, and for a player who chose him the game adds him to a world that is already joined, whichever it is (`addPerson` in `packages/renderer/src/look3/model.ts`). That works because every file's list of looks and of pictures starts with the village's. He may use plain colors, his face and the pictures that every chain keeps, so not `brick`, `stonebrick` or `ground-far`.

- `bun run size` checks the models and the JavaScript against the limits in `scripts/size.ts` of the project. For models, gzipped: village 600 KB, `bimo` 50 KB, `market-people` and `market` 560 KB together, `hypermarket-people` 300 KB, each other people file 260 KB, each city of World 6 160 KB, each other place 360 KB. A sharp floor is at most 250 KB for a phone and 400 KB for a larger screen. A picture of the story, the choice, the title or a badge is at most 220 KB, and 300 KB in its large size.
- The owner tried the phone test (`/dev/village`) and the game on a Poco F4 on 2026-12-25 and said everything is good. No numbers were written down, Worlds 3 to 5 are newer than that test, and no cheap phone has run it.

## Differences from the film

- The game uses its own ways and times, in `apps/web/src/village/places.ts` and `things.ts`, because the step to the counter takes 0.9 s, and in Worlds 2 to 5 the way in from the edge 2.6 s. In 4-3 and 4-4 a walk takes as long as its distance needs, at 1.6 m/s.
- Customers leave to the left, and the camera is back in the wide view when they wave, so no hand goes off the screen.
- Nenek stands behind the child at the counter and comes forward after a wrong total. In the market and the bakery Nenek stands on the customer's side of the child, so that the tails of her bubbles end at her.
- The boy's face is lighter under his cap.

## Files

| File | What it is |
|---|---|
| `../warung-look-3.blend` | The scene and the 300-frame film. Keep it next to this folder. |
| `../warung-look-3-light.blend` | The same scene with 102,000 triangles, made by `scripts/light.py`. The game's model comes from it. |
| `materials.blend` | All materials. They share one shader, the node group `Toon`. |
| `skeleton.blend` | The one skeleton and the movements `Idle`, `Walk`, `Ask`, `Pay`, `Wave`, `Counter`. |
| `scripts/tex` | The textures and faces. `faces3.mjs`, `bakerytex.mjs`, `branchtex.mjs`, `branch3.py` and `minimarketgoods.py` draw them. |

The film and the village of World 1:

| File | What it is |
|---|---|
| `scripts/kit3.py`, `people3.py`, `rig.py`, `village3.py`, `scene3.py` | Shader and shapes, people, skeleton and movements, the village, the set of the warung. Every other 3D script starts from these. `still_person()` of `rig.py` rigs a person for a still picture. Bimo and Tala then get arms and sleeves made for each pose, because a sleeve on the skeleton twists when the arm goes up. |
| `scripts/film.py`, `run3.py`, `final.py` | The film: its movements, the loading of the scene with the picture settings, and the writing of the `.blend` files. |
| `scripts/part.py`, `cast.py`, `hits.py` | Render a part of the film, render everyone in a row, and report who walks through what in the film. |
| `scripts/faces3.mjs` | Draws the faces and most textures into `scripts/tex`, with Node. A name after it draws one picture. |
| `scripts/light.py` | Writes the light copy of the scene that the game uses. |
| `scripts/stage.py` | Adds what the game needs to the light scene: egg, bag, note, wider trays, a place for Nenek, and the movement `Cheer` of the result. Run it after `light.py` and before `export3.py`. |
| `scripts/grounds.py` | Paints the sharp floor of a world in two sizes, with more detail than the picture inside its model. The game puts it over that one (`apps/web/src/village/ground.ts`). Needs `ffmpeg`. Run it again after a change to the light scene or to `ground()` in `village3.py`, and for a later world after a change to its place script: the floor also holds the soft dark under what stands on it. |
| `scripts/bimoexport.py` | Writes `bimo.glb` from `bimo()` of `people3.py`, with the triangles of Tala. He moves with the movements of `village.glb`. |
| `scripts/export3.py` | Writes a `.glb` of the game. Alone it writes `village.glb` from the light scene; the other export scripts run it for what they built. |
| `scripts/walks.ts`, `scripts/hits_game.py` | Check that nobody walks through anything in the game, at the title or at its results. Only the stages of Worlds 1 and 2. In Worlds 3 to 5 the tests of the game check the walks (`bakery.test.ts`, `minimarket.test.ts` and `hypermarket.test.ts` in `apps/web/src/village`), by how close two people come and not by their shapes. The first lines of `walks.ts` have the commands. |
| `scripts/title.mjs` | Makes `village.webp` and `village-large.webp` in `apps/web/src/title`, the still picture that the title shows until 3D is ready. Run it after a new model. Its first lines have the commands. |
| `scripts/map.py` | Makes the World 1 map in `apps/web/src/map`: `warung.webp`, both children standing, and `road.json`, the way they walk. Its first lines have the command. The circles of the stages are in `apps/web/src/map/spots.ts`; a stage that moves needs both. |
| `scripts/story.py` | Makes the still pictures of the game: the four of the story, the choice of a child, the badge of World 1 and Nenek on her cards, with the shut eyes of everyone in them. In the first one Bimo and Tala walk in and wave, from a strip of pictures each (`Coming.tsx`). They go to `opening`, `title`, `badge` and `ui` in `apps/web/src`. Its first lines have the command. The places of the words are in `OpeningScreen.tsx`; a person who moves may need new ones, and `e2e/story.spec.ts` tells you if words cover a face. |
| `scripts/linkpreview.py`, `linkpreview.ts` | Make the link preview and the icons of the game, in `apps/web/public`: the first renders the scene, the second (with `bun`) adds the logo and the tagline. Their first lines have the commands. |
| `scripts/screenshots.mjs` | Takes the two screenshots in `apps/web/public/screenshots` from the running game. Its first lines have the commands. |
| `scripts/turn.py` | Makes `turn.webp` in `apps/web/src/turn`, the picture behind the portrait screen: Oyen alone on the counter. It runs `story.py` up to its pictures. |

Worlds 2 to 5:

| File | What it is |
|---|---|
| `scripts/ownkit.py` | What the exports share: the chains, what a file may borrow and fill, and the two calls `people()` and `place()`. Read it before you add a person or a place. |
| `scripts/marketpeople3.py`, `bakerypeople3.py`, `minimarketpeople3.py`, `hypermarketpeople3.py` | Build the five customers of each world. The dicts `MARKET`, `BAKERY`, `MINIMARKET` and `HYPERMARKET` give their names in the model and their sizes. Si Kembar are two bodies, `Kembar` and `Kembar_2`, with one face picture. |
| `scripts/marketexport.py` | Writes `market-people.glb` or `market.glb`: after the file name comes `people` or `place`. |
| `scripts/branchpeople3.py` | Builds the five new customers of World 6 (`BRANCH`). What one holds in the hand that does not pay is named `palm...`, and Selancar's board `board...`, which goes with the chest. |
| `scripts/peopleexport.py` | Writes `bakery-people.glb`, `minimarket-people.glb`, `hypermarket-people.glb` or `branch-people.glb`: before the file name comes `bakery`, `minimarket`, `hypermarket` or `branch`. |
| `scripts/market3.py`, `bakery3.py`, `minimarket3.py`, `hypermarket3.py` | Build the four places, with the parts that the game draws on its own. The bakery and the minimarket reuse pieces of the market, such as the notes and the ground. |
| `scripts/bakeryexport.py`, `minimarketexport.py`, `hypermarketexport.py` | Write `bakery.glb`, `minimarket.glb` and `hypermarket.glb`, the places alone. |
| `scripts/branch3.py` | Builds the shop of the branches of World 6: what the four cities share, and for each city in `CITIES` its window view, shelf goods, floor and hanging things. A new city adds these four functions and one line there, its floor painter in `grounds.py`, its limit in `scripts/size.ts` of the project and, for a picture of its own, a line in `PICTURES` of `branchexport.py`. Run by itself it draws `tex/branch-edge.png`. |
| `scripts/branchexport.py` | Writes the shop of one city: before the file name comes `bandung`, `yogya`, `bali` or `jakarta`. `jakarta` also has the sign of 6-4: `Sign`, a cloth over each word (`Cloth_Laris`, `Cloth_Manis`, `Cloth_Jakarta`) and `Sign_Counter`, the same sign for a passed shift. |
| `scripts/branchshot.py` | Pictures of a city through the cameras of the game, by day and at closing time: `-- CITY OUT name`. Its first lines list the names. |
| `scripts/bakerytex.mjs` | Draws the 50 note and the shop sign of the bakery into `scripts/tex`, with Node. |
| `scripts/branchtex.mjs` | Draws the sign of 6-4 into `scripts/tex`, with Node. |
| `scripts/bakerygoods.py` | The pictures of the page for World 3 (breads, plate, tray, boxes), into `apps/web/src/world/bread/pictures`. |
| `scripts/minimarketgoods.py` | The pictures of the page for World 4, into `apps/web/src/world/basket/pictures`, and the `mini-*` textures that the place needs. |
| `scripts/hypermarketgoods.py` | The pictures of the page for World 5, into `apps/web/src/world/deal/pictures`. It also builds the fan and the rice cooker that stand on the counter in 3D (`kipas3`, `penanak3`), which `hypermarket3.py` uses. |
| `scripts/branchgoods.py` | The pictures of the page for World 6 (ten: seven souvenirs, two of the key ring, which is the eighth, and the box of 10), into `apps/web/src/world/branch/pictures`. Each souvenir is also a maker (`jaket3`, `bakpia3` and so on) for the shelves of the shops of World 6. |
| `scripts/newcast.py` | Renders any new people of Worlds 2 to 5 side by side, as light and outlined as in the game: `-- OUT Pos,Guru,Satpam`. |
| `scripts/marketcast.py` | The five of the market in a row, with one face: `-- OUT mood`, 0 to 3. |
| `scripts/marketshot.py`, `bakeryshot.py`, `minimarketshot.py`, `hypermarketshot.py` | Pictures of a place through the cameras of the game: `-- OUT name`. Their first lines list the names. |
| `scripts/marketmap.py` | Makes the World 2 map in `apps/web/src/map`, and for all maps the walk and the run of both children: four strips, `{bimo,tala}-{step,run}-walk.webp`, 40 and 32 pictures a round, to the right and to the left (not mirrored: Tala's braid is on one side). Stage circles: `apps/web/src/world/market-map.ts`. `ONLY=map` or `ONLY=walk` makes one of the two. |
| `scripts/bakerymap.py`, `minimarketmap.py`, `hypermarketmap.py` | Make the maps of Worlds 3 to 5 there. Each holds a copy of the stage circles (`SPOTS`) of `bakery-map.ts`, `minimarket-map.ts` or `hypermarket-map.ts` in `apps/web/src/world`; a stage that moves needs both. |
| `scripts/branchmap.py` | Makes the map of World 6 there: the road through four districts on one land. Every landmark (tea hills, joglo, volcano, split gate, jukung, Monas) is a model that stands on the ground with its own shadow. What matters is between x 75 and 769 of the drawing, because a small phone and a tablet cut the sides. It takes the bus station from `hypermarketmap.py`. It holds the stage circles (`SPOTS`), which `branch-map.ts` will need too. |
| `scripts/mapkit.py` | What the maps share: the camera, roads, bold shop names and the fronts of the minimarket and the hypermarket. |
| `scripts/marketbadge.py`, `bakerybadge.py`, `minimarketbadge.py`, `hypermarketbadge.py` | Make the badge pictures of Worlds 2 to 5 and their shut eyes, into `apps/web/src/badge`. `branchbadge.py` makes those of World 6. |
| `scripts/storymarket.py` | Makes the three pictures of the scene before the World 2 map and their shut eyes, into `apps/web/src/story`. It runs `story.py` and `marketbadge.py` up to their people, so no shop is built twice. The places of the words are in `story/market.tsx`, and `e2e/scene.spec.ts` tells you if words cover a face. |
| `scripts/storybakery.py` | Makes the three pictures of the scene before the World 3 map and their shut eyes, into `apps/web/src/story`. It runs `marketbadge.py` and `bakerybadge.py` up to their people, and takes its helpers from `storymarket.py`. Opa Roti is `opa` in `bakerypeople3.py`: only the story has him, so no export changes. The places of the words are in `story/bakery.tsx`. |
| `scripts/storywedding.py` | Makes the two pictures of the scene before stage 3-4 and their shut eyes, into `apps/web/src/story`. It runs `bakerybadge.py` up to its people, and takes its helpers from `storymarket.py`. The places of the words are in `story/wedding.tsx`. |
| `scripts/storyminimarket.py` | Makes the two pictures of the scene before the World 4 map and their shut eyes, into `apps/web/src/story`. It runs `bakerybadge.py` and `minimarketbadge.py` up to their people, and builds the scanner of the shift with the code of `minimarketgoods.py`. The places of the words are in `story/minimarket.tsx`. |
| `scripts/storyhypermarket.py` | Makes the two pictures of the scene before the World 5 map and their shut eyes, into `apps/web/src/story`. It runs `storyminimarket.py` up to its pictures, for `cast()`, and `minimarketbadge.py` up to its people. The places of the words are in `story/hypermarket.tsx`. |
| `scripts/storygrandopening.py` | Makes the two pictures of the scene before stage 5-1 and their shut eyes, into `apps/web/src/story`. It runs `storyminimarket.py` up to its pictures, for `cast()`, and `hypermarketbadge.py` up to its people. The places of the words are in `story/grandopening.tsx`. |
| `scripts/storybranches.py` | Makes the two pictures of the scene before the World 6 map and their shut eyes, into `apps/web/src/story`. It runs `storyminimarket.py` up to its pictures, for `cast()`, `hypermarketbadge.py` up to its people, and `hypermarketmap.py` for the bus station. The places of the words are in `story/branches.tsx`. |
| `scripts/storycities.py` | Makes the four pictures of the scenes before 6-1 to 6-4 and their shut eyes, into `apps/web/src/story`. It runs `storyminimarket.py` up to its pictures, for `cast()`, and `branchbadge.py` up to its people, once for each city, without the sign of 6-4. The places of the words are in `story/bandung.tsx`, `yogya.tsx`, `bali.tsx` and `jakarta.tsx`. |
| `scripts/storyending.py` | Makes the five pictures of the ending and their shut eyes, into `apps/web/src/story`. It runs `story.py` up to its pictures, so the warung, the people and the calculator are those of the opening, and builds the new aprons, the bus, and Mbak Ayu and Mas Bagus in everyday clothes. The customers of World 6 are those of `branchpeople3.py`, and the photos of the four branches are their shops, set up as `branchbadge.py` does. The places of the words are in `story/ending.tsx`; a person who moves may need new ones. |
| `scripts/storykit.py` | What `story.py`, `storymarket.py`, `storybakery.py`, `storywedding.py`, `storyminimarket.py`, `storyhypermarket.py`, `storygrandopening.py`, `storybranches.py`, `storycities.py` and the four badges share: the walk, the cheer, the cameras and the shut eyes. |
| `scripts/life.py` | What moves on the maps: the chickens with joints, the people, Oyen and the wind. The five map scripts use it and write `life/NAME-life.webp`, `NAME-life-large.webp` and `NAME.json` in `apps/web/src/map`. See "Moving things" below. |

A person's face is the number `mood` on its body: 0 calm, 1 happy, 2 sad, 3 blink. `Villager_1` to `Villager_3` are the bodies of Ibu, Kid and Bapak with other materials.

## Rebuild

Run every command from this folder, unless it says otherwise. The output goes to the folder after `--`. `final.py` stops if a scene is already there, so changes made by hand are never overwritten.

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
PYTHONHASHSEED=0 $B -b --factory-startup ../warung-look-3-light.blend -P scripts/grounds.py -- ../../../apps/web/src/world/ground   # the sharp floor of World 1
```

Worlds 2 to 5 come from their scripts alone, without a scene file. They borrow from `village.glb`, and each file borrows from those before it, so keep this order. Bimo borrows from `village.glb` alone. `PYTHONHASHSEED=0` keeps the grain of the wood the same from run to run. Even so, an export is never byte for byte the same, so do not commit a new one of a file you did not mean to change.

```sh
export PYTHONHASHSEED=0
W=../../../apps/web/src/world
$B -b --factory-startup -P scripts/bimoexport.py -- $W/bimo.glb
node scripts/bakerytex.mjs                                                                 # 2 textures of the bakery
node scripts/branchtex.mjs                                                                 # the sign of 6-4
$B -b --factory-startup -P scripts/marketexport.py -- $W/market-people.glb people
$B -b --factory-startup -P scripts/marketexport.py -- $W/market.glb place
$B -b --factory-startup -P scripts/peopleexport.py -- bakery $W/bakery-people.glb
$B -b --factory-startup -P scripts/peopleexport.py -- minimarket $W/minimarket-people.glb
$B -b --factory-startup -P scripts/bakeryexport.py -- $W/bakery.glb
$B -b --factory-startup -P scripts/minimarketgoods.py -- $W/basket/pictures                # pictures of the page and textures, before the minimarket
$B -b --factory-startup -P scripts/minimarketexport.py -- $W/minimarket.glb
$B -b --factory-startup -P scripts/bakerygoods.py -- $W/bread/pictures                     # pictures of the page
$B -b --factory-startup -P scripts/peopleexport.py -- hypermarket $W/hypermarket-people.glb
$B -b --factory-startup -P scripts/peopleexport.py -- branch $W/branch-people.glb
$B -b --factory-startup -P scripts/hypermarket3.py                                         # 4 textures of the hypermarket
$B -b --factory-startup -P scripts/hypermarketexport.py -- $W/hypermarket.glb
$B -b --factory-startup -P scripts/hypermarketgoods.py -- $W/deal/pictures                 # pictures of the page
$B -b --factory-startup -P scripts/branchgoods.py -- $W/branch/pictures                      # pictures of the page of World 6
$B -b --factory-startup -P scripts/branch3.py                                              # 1 texture of the branches
for city in bandung yogya bali jakarta; do $B -b --factory-startup -P scripts/branchexport.py -- $city $W/$city.glb; done
for place in market bakery minimarket hypermarket; do $B -b --factory-startup -P scripts/grounds.py -- $W/ground $place; done   # the sharp floors
for city in bandung yogya bali jakarta; do $B -b --factory-startup -P scripts/grounds.py -- $W/ground $city; done
```

| After a new | Export again, in this order |
|---|---|
| `village.glb` | all fourteen files above |
| `market-people.glb` | `market`, `bakery-people`, `minimarket-people`, `hypermarket-people`, `branch-people`, `bakery`, `minimarket`, `hypermarket`, `bandung`, `yogya`, `bali`, `jakarta` |
| `bakery-people.glb` | `minimarket-people`, `hypermarket-people`, `branch-people`, `bakery`, `minimarket`, `hypermarket`, `bandung`, `yogya`, `bali`, `jakarta` |
| `minimarket-people.glb` | `hypermarket-people`, `branch-people`, `minimarket`, `hypermarket`, `bandung`, `yogya`, `bali`, `jakarta` |
| `hypermarket-people.glb` | `branch-people`, `hypermarket`, `bandung`, `yogya`, `bali`, `jakarta` |
| `branch-people.glb` | `bandung`, `yogya`, `bali`, `jakarta` |

Nothing borrows from a place or from `bimo.glb`.

The maps and badges write large pictures to the first folder and the files of the game to the second. They need ffmpeg.

The story, the choice, the title and the badges have the same two sizes as the maps below: `story-1.webp` and `story-1-large.webp`. The shut eyes are cut from the same render, at 3 pixels per unit (`CELL` in `storykit.py` and in `apps/web/src/ui/VillagePicture.tsx`), so make them again together with the pictures.

Each map has two sizes in the game: `pasar.webp`, 2532 pixels wide, for a phone, and `pasar-large.webp`, 3376 wide, for a tablet or a computer. The browser takes the one that fits, and the service worker keeps the large one only on a device that asked for it. `map_files()` in `mapkit.py` writes both.

```sh
$B -b --factory-startup -P scripts/map.py -- /tmp/map ../../../apps/web/src/map            # World 1 map
$B -b --factory-startup -P scripts/marketmap.py -- /tmp/pasar ../../../apps/web/src/map    # World 2 map and the walk
$B -b --factory-startup -P scripts/bakerymap.py -- /tmp/roti ../../../apps/web/src/map
$B -b --factory-startup -P scripts/minimarketmap.py -- /tmp/mini ../../../apps/web/src/map
$B -b --factory-startup -P scripts/marketbadge.py -- /tmp/pasar ../../../apps/web/src/badge
$B -b --factory-startup -P scripts/bakerybadge.py -- /tmp/roti ../../../apps/web/src/badge
$B -b --factory-startup -P scripts/minimarketbadge.py -- /tmp/mini ../../../apps/web/src/badge
$B -b --factory-startup -P scripts/hypermarketmap.py -- /tmp/hyper ../../../apps/web/src/map
$B -b --factory-startup -P scripts/hypermarketbadge.py -- /tmp/hyper ../../../apps/web/src/badge
$B -b --factory-startup -P scripts/branchmap.py -- /tmp/cabang ../../../apps/web/src/map
$B -b --factory-startup -P scripts/branchbadge.py -- /tmp/cabang ../../../apps/web/src/badge
$B -b --factory-startup -P scripts/storymarket.py -- /tmp/lapak ../../../apps/web/src/story
$B -b --factory-startup -P scripts/storybakery.py -- /tmp/resep ../../../apps/web/src/story
$B -b --factory-startup -P scripts/storywedding.py -- /tmp/kawin ../../../apps/web/src/story
$B -b --factory-startup -P scripts/storyminimarket.py -- /tmp/pindai ../../../apps/web/src/story
$B -b --factory-startup -P scripts/storyhypermarket.py -- /tmp/besar ../../../apps/web/src/story
$B -b --factory-startup -P scripts/storygrandopening.py -- /tmp/buka ../../../apps/web/src/story
$B -b --factory-startup -P scripts/storybranches.py -- /tmp/berangkat ../../../apps/web/src/story
$B -b --factory-startup -P scripts/storycities.py -- /tmp/kota ../../../apps/web/src/story
$B -b --factory-startup -P scripts/storyending.py -- /tmp/pulang ../../../apps/web/src/story
```

After a new `village.glb`, run `title.mjs`, or the title jumps when 3D arrives. A browser test, "3D comes to the title without a jump", fails if you forget.

Run `hits.py` after you move a person, a tree or anything else on the ground. Only Tala touching the counter (`plank.002`, `base`) is fine.

Rendering the film in four parts at once takes about a minute.

The scripts load each other in this order: `kit3` (shader and shapes), `people3`, `rig` (skeleton and movements), `village3`, `scene3`, `film`, `run3`, `final`.

## Moving things

The map stays one still picture. `life.py` poses one thing at a time in the whole scene, renders a box around it at the large size and cuts out what changed, so shadows and what stands before it are right. The cells are packed into one sheet (the small one is exactly 0.75 of the large one) with `NAME.json`, whose format `apps/web/src/map/life/life.ts` reads. All numbers are pixels of the large picture, and those of the cells are multiples of 4.

- A map script makes them after its map, only at full size (`SCALE=4`, the default). A run takes a few minutes. Do not run the same map twice at once: both write to the same folder.
- After a run, format the data: `bunx oxfmt apps/web/src/map/life/*.json`. Then run `bun test apps/web/src/map/life/life.test.ts`, which also fails when the small sheet and the gzipped data of a map are over 500 KB. The script prints the share of each thing.
- Smooth means many pictures a second, not only many frames of the browser. Quick movements (birds, waves, Oyen's ears) have a picture every 33 ms. Slow ones (wind, breath, Oyen's tail) have few pictures, and the game fades each into the next: `blend` in `Mover.clip`. `life.test.ts` fails when a clip does neither.
- A chicken or chick is a `Bird(kind, places, size)` near the top of its map script, with two places in pixels of the 844 x 390 drawing. The first is where it stands in the still picture, with the way it faces. It walks between them.
- The pictures of a bird are all made at its first place, with a see-through shadow, and the game moves them. So one set does for every place, but the ground must be about the same there. `clear_ground()` takes away the grass and flowers where birds stand and walk, or a flower before the bird would leave a hole in it.
- The script stops if a bird could touch another bird, stand on the road, or show within `x-46..x+88, y-66..y+48` of a stage circle (its stars and the tap hand). Move its places then. Bushes, pots and crates are checked by eye.
- To add a moving thing, add its mover to the list of `life_files` at the end of the map script: `bird_mover`, `folk(name, rest)`, `oyen_mover()`, `flags_mover`, `palm_mover(px, py)` or `balloon_movers()`. `rest` is how long it stands still, from and to, in ms.
- People whose eyes are already shut in the still picture (Nenek, Kakek) do not blink.
- Oyen's shut eyes are `tex/oyen-blink.png`: `node scripts/faces3.mjs oyen-blink`.
- After any change to a map's scene, run that map's script again, or the cells no longer fit the picture behind them.

## Rules for a new person or place

- A person's name in the dict of its world (`Pos`) is its name in the model. `looks` in `apps/web/src/village/<world>-place.ts` maps the look of the game (`pos`) to it.
- A part that the game moves or draws only sometimes needs an entry in `PARTS` (name in the game, start of the name of its empty). The game finds it by that name.
- A place may fill only two picture slots of the chain: `brick`, its own atlas of 512 x 512, and `ground-far`.
- A work table has its far edge at `y` -1.95, about 1.345 high, and the same numbers in `table` of the place.
- The ways people walk are in the place file too (`queue`, `enters`, `leaving`, `helping`, `home`, `stroll`). A world starts from `MARKET` and changes what differs.
- One customer can be two bodies: `pairs` in the place file names the second one. A large hand needs an entry in `hands`, and an item that stands on the counter after the total one in `big`. One who holds something in the hand that does not pay needs an entry in `carries`, and then waves with the other hand alone.
- `toon(name, ...)` returns the material that already has that name. New values need a new name.
- People get flatter light than things. While `PERSON[0]` in `kit3.py` is true, `toon()` uses it and adds `.person` to the name of the material (`navy.person`), except for `skin-*`. Look a material of a person up by that name.
- The sewn borders are `sew(name, base)` in `people3.py`. `faces3.mjs` draws them as `tex/sew-*.png`, and all of them share one picture of 512 x 512 in `village.glb`, `cloth`. `SEWN` in `export3.py` says which rows each one has. The picture is full: the four borders take all 512 rows.
- `sculpt()` in `scene3.py` joins balls and tubes into one smooth skin with a voxel remesh, and mirrors it. Oyen's head and body are made with it. `light.py` leaves him as he is (`KEEP`), so his triangles are the numbers in `oyen()`.
- Oyen's picture `tex/oyen.png` holds half of his head, half of his body and his tail, seen from the front. `oyen()` in `faces3.mjs` draws it.
- The thumb holds the note in the game. A test, "the money is between the thumb and the fingers", fails if a new hand is too small.
- For bold text, do not use a curve's `offset`: it makes spikes. Put copies of the text on a small ring, as `minimarketgoods.py` and `mapkit.py` do.
- Stay under the size limits above.

## Add a world

1. Write its people script and add its dict to `peopleexport.py` and `newcast.py`. Draw the faces with `faces3.mjs`.
2. Write its place script and export script, after `bakery3.py` and `bakeryexport.py`. Name the files `<world>-people.glb` and `<world>.glb`: the service worker pairs them by these names. The cities of World 6 are the exception: `branch-people` belongs to four places, so the service worker gets a list for them with #109.
3. Write `apps/web/src/village/<world>-place.ts`, add the chain to `WORLDS` in `village.ts`, and the id to `VillageWorld` and `WORLDS` in `shift/view.ts`.
4. Add its limits to `scripts/size.ts` of the project.
5. Give its floor painter the `more` of the others, add a paint for it to `scripts/grounds.py`, and its two files to `apps/web/src/village/ground.ts`.
6. Write its map and badge scripts, after `bakerymap.py` and `bakerybadge.py`.

## The owner's rules for this work

- Commit only when the owner says so.
- No paid tools and no downloaded models.
- No three.js or other 3D library. No FBX: the game uses `.glb`.
- The owner is new to Blender. Say exactly where to click.
