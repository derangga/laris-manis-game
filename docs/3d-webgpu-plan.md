# WebGPU against WebGL2, on one dev page: plan

30 December 2026. This plan builds a test, not a feature. No player downloads any of it.

## Goal, today, and what we want

**Goal.** Know from two real phones if WebGPU draws the village enough faster to be worth a second renderer. The reason to look is the new technology: nobody has seen the 3D game run slowly.

**Today.**

- `createLook3` in `packages/renderer/src/look3/renderer.ts` draws all 3D with WebGL2. It has four shader programs: color, outline, shadow and the dark under a person.
- `/dev/village` draws a film with seven people and has a 2-minute phone test. The test passes at 58 fps or more, with 95% of the frames under 20 ms (`apps/web/src/dev/renderer/measure.ts`).
- The game sends each thing up to three times in a frame: shadow, color and outline.
- WebGPU works in the Chromium that Playwright uses on this Mac. I tried it. The types are in our TypeScript already, so no package is needed.

**What we want.** `/dev/village?gpu=webgpu` shows the same picture as `/dev/village`, and one report from each phone run says which is faster and by how much.

## The phones

| Phone | Android | WebGPU in Chrome | What it tells us |
|---|---|---|---|
| POCO F4 | 14 | Should work: Android 12 or later with a Qualcomm GPU | The one that decides, as it is the slower of the two |
| iQOO 15 | 16 | Should work, for the same reason | That WebGPU is not worse on a new, fast phone |

The support is from the [status page of the WebGPU group](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status), edited on 2 October 2026. That both phones have a Qualcomm GPU is from memory. The first run shows if it is right.

**Neither is a cheap family phone.** A win here shows that WebGPU can be faster. It does not show that it helps the phones that need it.

## The approach

### 1. A second renderer with only what the page uses

A new file, `packages/renderer/src/look3/webgpu.ts`, exports:

```ts
export function createLook3Gpu(
  canvas: HTMLCanvasElement,
  model: Look3Model,
  pictures: ReadonlyArray<ImageBitmap>,
  site: Site,
  events: { onLost: (why: string) => void; onError: (why: string) => void },
): Promise<(Pick<Look3Renderer, "resize" | "draw" | "dispose"> & { about: string }) | undefined>;
```

It returns `undefined` if there is no WebGPU, no adapter or no device. It asks for those before it touches the canvas. `light`, `dropPixels` and `ground` are left out, as the page does not call them.

**`renderer.ts` keeps its behavior.** It only exports what the new file shares, such as the sizes and colors, so the two cannot drift apart.

### 2. The same picture, drawn the way WebGPU likes

| Part | WebGL2 today | WebGPU |
|---|---|---|
| Bones of each thing | Sent again for each of its passes | All things in one storage buffer, written once a frame. Each draw finds its own by `firstInstance` |
| Antialiasing | The browser does it | Our own 4x texture, not stored after the pass |
| Number precision | `mediump` in the color shader | `f16` where the phone has `shader-f16`, else `f32` |
| Mipmaps | `generateMipmap` | A small pass that draws each level |
| Depth | -1 to 1 | 0 to 1. The new file converts the matrices, and `camera.ts` stays as it is |
| Shadow lookup | y goes up | y goes down, so it is turned over |

**Precision matters for a fair test.** `mediump` lets a phone calculate with 16 bits, which is often faster. A plain translation to WGSL would use 32 bits and could lose for that reason alone. The report says which one ran.

### 3. A load that shows a difference

At the normal load both renderers may simply reach the limit of the screen, and then the test says nothing. So the page gets two options, which work the same for both renderers:

| Option | What it makes heavier | What it stands for |
|---|---|---|
| `?pixels=4` | Pixels per point, in place of at most 2 | The shader and the shadow lookups. I expect this to be the limit in our game |
| `?copies=20` | Every moving thing is drawn that many times in the same place | Draw calls and JavaScript. This is where WebGPU should be strongest |

The report of the phone test gets four more lines: the renderer with its precision and GPU, the real size of the picture, the copies, and the average time of `draw` in JavaScript.

### 4. How to run it

1. I run `bun run phone-test`. It serves a minified build on port 5173.
2. You connect the phone by USB and forward port 5173 in `chrome://inspect` on the Mac. WebGPU needs `localhost` or HTTPS, so the Wi-Fi address does not work. `adb` is not installed here and is not needed.
3. With WebGL2, raise `pixels` until the page shows less than about 45 fps. Use that number for both renderers. Do the same for `copies`.
4. For each of the two loads, run the test in this order: WebGL2, WebGPU, WebGPU, WebGL2. Then a phone that gets warm slows both equally.

That is 8 runs of 2 minutes for each phone. Turn battery saver off, and let the phone cool between the two loads.

## The decision: 25%

You asked for a number. I recommend **25% more frames per second at the same load**.

| Limit | What it means | Why, or why not |
|---|---|---|
| 10% | 45 becomes about 50 fps | Two runs on a warm phone can differ by almost this much |
| **25%** | 45 becomes about 56 fps | Too large for chance, and a slow phone would come close to 60 |
| 50% | 45 becomes about 68 fps | Would refuse a gain that a child can see |

These are judgments, not measurements. If two runs of the same renderer differ by more than 10%, the limit is too low for that phone, and we run again.

| Result | What we do |
|---|---|
| `pixels` is 25% faster or more on the POCO F4, and the iQOO 15 is not over 5% slower | Write the plan for the whole game, with WebGL2 as the fallback |
| Only `copies` is that much faster | Stay on WebGL2. Our game does not draw that much. Remember it for a stage with a crowd |
| Neither | Stay on WebGL2 |

In the last two cases a second commit deletes `webgpu.ts` and `?gpu`, and the numbers go into `docs/tech-stack.md`. `?pixels` and `?copies` stay, as they also help to test WebGL2.

**What would change this:** wanting something that only WebGPU can do, such as thousands of moving particles. Then speed is not the reason, and this test does not decide.

## Files

| File | Change |
|---|---|
| `packages/renderer/src/look3/webgpu.ts` | New |
| `packages/renderer/src/look3/webgpu.test.ts` | New: the converted matrices, and `undefined` without WebGPU and with the canvas untouched |
| `packages/renderer/src/look3/renderer.ts` | Exports what is shared. No change in behavior |
| `apps/web/src/dev/village/page.tsx` | `?gpu=webgpu`, loaded only then, with `?pixels` and `?copies` |
| `apps/web/src/dev/renderer/phone-test.tsx`, `measure.ts`, `measure.test.ts` | The new lines, and a lost WebGPU device stops the test as lost WebGL graphics do |
| `docs/local-development.md` | The three options and the steps above |

Building and checking this takes me roughly 15 minutes. This is an estimate. The phone runs are yours: about 25 minutes for each phone.

## Done when

- At `?frame=60`, in both views, the two renderers give the same picture next to each other on the Mac. Small differences at edges are fine. Differences in color, shadows or outlines are not.
- Chromium reports no WebGPU errors. They come later and quietly, so the page shows them.
- `bun run test`, `typecheck` and `lint` pass, and `bun run size` gives the same numbers as before.
- The 16 reports are in, and the result is in `docs/tech-stack.md`.

## What can go wrong

| Case | What happens |
|---|---|
| No WebGPU, or no device | The page says so and draws nothing. It does not switch to WebGL2 by itself, or a report could name the wrong renderer |
| The device is lost in a run | The test stops and says it, as today. No rebuild in this version: reload the page |
| Chrome makes a very large picture smaller | The report has the real size. Two runs with another size are not compared |
| WebGPU wins only because it sends the bones once | WebGL2 could do this too, with a uniform buffer. If only `copies` wins, that is the likely reason, and it would be the cheaper change |
| The phone draws with `f32` | The result still counts, as that is what a player with this phone would get |

**Migration and older versions:** none. The game never imports the new file, no save changes, and dev pages are not in the production build.

## Not in this plan

- **The fallback in the game.** If WebGPU wins, that plan has to cover: choosing before the canvas is used, as `prepare()` in `village.ts` answers at once and WebGPU does not; downloading only one renderer; building again after a lost device; the sharp ground; light mode; a switch to force WebGL2; and the end-to-end tests, which look for `webgl2` by name.
- **Safari and iPhones.** WebGPU is on by default from iOS 26, but there is no iPhone to test with.
- **Making WebGL2 cheaper**, such as a step of 1.5 pixels per point for slow phones, or fewer shadow lookups. Nothing is slow today. These help every phone, so do them first if one turns out slow.
- **The 2D renderer** in `packages/renderer/src/renderer.ts`.

## Risks

- **A tie is the most likely result.** The limit of our game is probably the pixels, and those cost about the same in both. I have not measured this.
- **The result is for two phones.** Android phones differ a lot, and one developer [reports](https://forum.babylonjs.com/t/webgpu-on-mobile-is-it-ready/63694) WebGL2 being faster than WebGPU on a Pixel 5.
