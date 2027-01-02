// Films the real game one frame at a time. The game's clock stands still between frames, so the
// footage is smooth however long a screenshot takes.
import { chromium } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";

const FPS = 60;
// Playwright's clock gives an animation frame every 16 ms. One of them for each frame of the video
// plays the game 4% slower, which nobody sees, and 16.7 would skip some.
const STEP_MS = 16;

export type Size = { width: number; height: number; scale: number };
/** `until` films up to this beat of the song, counted from the start of the shot. */
export type Camera = { page: Page; until: (beat: number) => Promise<void> };

const BEAT_FRAMES = (FPS * 60) / 128;
/** A beat of the song, in milliseconds of the game. */
export const BEAT_MS = BEAT_FRAMES * STEP_MS;

export const openBrowser = () =>
  chromium.launch({
    channel: "chromium",
    // The last two make it finish drawing before a picture is taken.
    args: [
      "--mute-audio",
      "--use-angle=metal",
      "--run-all-compositor-stages-before-draw",
      "--disable-checker-imaging",
    ],
  });

export async function openPage(browser: Browser, size: Size, save?: object) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.scale,
    hasTouch: true,
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  // The scene behind the title and the result draws 30 times a second, to spare a phone. In a video of
  // 60 that stutters, so here it draws every time.
  await page.route("**/src/village/village.ts*", async (route) => {
    const response = await route.fetch();
    const code = await response.text();
    const body = code.replace("const FRAME_MS = 1e3 / 30;", "const FRAME_MS = 0;");
    if (body === code) {
      throw new Error("village.ts has no FRAME_MS to change");
    }
    await route.fulfill({ response, body });
  });
  await page.clock.install();
  if (save) {
    await page.addInitScript(
      (text) => localStorage.setItem("larismanis.save", text),
      JSON.stringify(save),
    );
  }
  return page;
}

// Page.clock does not move CSS, so each animation is stopped and moved by hand.
const moveCss = (page: Page) =>
  page.evaluate((step) => {
    const seen = ((globalThis as { filmed?: WeakSet<Animation> }).filmed ??= new WeakSet());
    for (const one of document.getAnimations()) {
      if (one.playState === "finished" || one.playState === "idle") {
        continue;
      }
      const at = seen.has(one) ? Number(one.currentTime ?? 0) + step : 0;
      seen.add(one);
      const end = Number(one.effect?.getComputedTiming().endTime ?? Infinity);
      if (at >= end) {
        one.finish();
      } else {
        one.pause();
        one.currentTime = at;
      }
    }
  }, STEP_MS);

/** Stops the game's clock, which from here moves only when it is told to. */
export const freeze = async (page: Page) =>
  page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));

/** Moves the game on without filming it. */
export async function skip(page: Page, seconds: number) {
  await page.clock.runFor(Math.round(seconds * 1000));
  await page.evaluate(() =>
    document.getAnimations().forEach((one) => {
      if (Number.isFinite(Number(one.effect?.getComputedTiming().endTime))) one.finish();
    }),
  );
}

/** Taps a button and shows where, as a ring that grows and fades. */
export async function tap(page: Page, name: string | RegExp) {
  const button = page.getByRole("button", { name, exact: true }).first();
  const { x, y, width, height } = (await button.boundingBox())!;
  await page.evaluate(
    ([left, top]) => {
      const ring = document.createElement("div");
      ring.style.cssText = `position:fixed;left:${left - 24}px;top:${top - 24}px;width:48px;height:48px;box-sizing:border-box;border-radius:50%;border:5px solid #fff;background:#ffffff80;box-shadow:0 0 0 2px #12363a;z-index:99999;pointer-events:none`;
      document.body.append(ring);
      const grows = { opacity: [1, 1, 0], transform: ["scale(.55)", "scale(.9)", "scale(1.35)"] };
      ring.animate(grows, { duration: 380, fill: "forwards" }).onfinish = () => ring.remove();
    },
    [x + width / 2, y + height / 2] as const,
  );
  await button.tap({ force: true });
}

/** Films what `play` shows into one H.264 file. */
export async function film(page: Page, file: string, play: (camera: Camera) => Promise<void>) {
  const session = await page.context().newCDPSession(page);
  const encoder = spawn(
    "ffmpeg",
    [
      ...["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-"],
      // A key frame every quarter of a second, as the edit jumps about in the file.
      ...["-c:v", "libx264", "-crf", "12", "-preset", "fast", "-g", "15", "-pix_fmt", "yuv420p"],
      ...["-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv"],
      ...["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", file],
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(encoder, "close");
  let frames = 0;
  const { width, height } = page.viewportSize()!;
  const scale = await page.evaluate(() => devicePixelRatio);
  const shoot = async () => {
    const { data } = await session.send("Page.captureScreenshot", {
      format: "jpeg",
      quality: 97,
      optimizeForSpeed: true,
      // Without it the picture has one pixel for each point.
      clip: { x: 0, y: 0, width, height, scale },
    });
    return data;
  };
  await play({
    page,
    until: async (beat) => {
      for (const end = Math.round(beat * BEAT_FRAMES); frames < end; frames++) {
        await page.clock.runFor(STEP_MS);
        await moveCss(page);
        // Now and then the browser takes a picture with a piece of the page not drawn yet. The game
        // stands still here, so the picture is complete once two in a row are the same.
        let data = await shoot();
        for (let last = ""; data !== last;) {
          last = data;
          data = await shoot();
        }
        if (!encoder.stdin.write(Buffer.from(data, "base64"))) {
          await once(encoder.stdin, "drain");
        }
      }
    },
  });
  encoder.stdin.end();
  const [code] = await done;
  if (code !== 0) {
    throw new Error(`ffmpeg ended with ${code} for ${file}`);
  }
  return frames;
}
