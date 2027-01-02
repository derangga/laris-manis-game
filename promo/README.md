# The promo video

Two videos of 56 seconds with the same story: a wide one (1920 x 1080) and a tall one (1080 x 1920). [fframes](https://github.com/dmtrKovalenko/fframes) draws them from `src/`. The song, the footage and the pictures are made by the scripts here, so none of them is in git.

## Make the videos

Run these in `nix develop .#promo`, from this folder. The first four are needed once, and again when their source changes.

```sh
python3 scripts/fonts.py ../apps/web/public/fonts/grandstander-latin-wght-normal.woff2
python3 scripts/song.py
bun scripts/assets.ts      # the logo, pictures of the story and sounds of the game
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P scripts/crowd.py -- media      # every customer, for the ending
bun scripts/capture.ts     # films the game, or one shot: bun scripts/capture.ts market
./render.sh                # writes both videos and their small copies to out/
```

`capture.ts` needs the game on port 5199: `bunx vite --port 5199 --strictPort` in `apps/web`.

## Change the video

Every time in `src/lib.rs` is a beat of the song, which has 128 beats a minute. The constants at the top say on which beat each scene starts. Another tempo or length also needs a change in `src/draw.rs`, `scripts/song.py`, `scripts/step.ts` and the number of frames in `render.sh`, and a later tap in `scripts/capture.ts` needs its sound moved in `src/lib.rs`. `target/release/wide preview` plays the video in a window, and `target/release/wide strip all -n 30 -o strip.png` shows it in one picture.
