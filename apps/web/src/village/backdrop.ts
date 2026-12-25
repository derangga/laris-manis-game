// The village behind the title and both results. At the title Nenek waves. After a shift Nenek
// cheers and Tala waves, or the evening comes. They stand right of the logo or the board. At a
// result the jar is on the counter beside them.
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Shot } from "@laris/renderer/3d/camera";
import { inOut } from "@laris/renderer/easing";
import type { Look3Model } from "@laris/renderer/look3/model";
import { FRAMES_PER_SECOND } from "@laris/renderer/look3/moves";
import type { Drawn3, Mood } from "@laris/renderer/look3/renderer";
import type { Backdrop, ResultLayout } from "../shift/view";
import { present } from "../present";
import type { Screen } from "../ui/screen";
import { blinks, camerasOf, oyenOf, pose, ramp } from "./figures";
import type { Act, Spot } from "./figures";
import { COUNTER } from "./places";

// In the sun, and with room for both arms of Nenek.
export const TALA_AT: Spot = [-0.03, 0.52];
export const NENEK_AT: Spot = [0.68, 0.61];
// The view of the shift as its last customer leaves, closer and to the left, so that the shop is
// beside the board.
const CROP = { zoom: 1.42, right: -0.22, up: -0.173 };

// They do so this long, again and again, in seconds.
const CHEER = 2.6;
const EVERY = 7;
// The title starts as its still picture, ../title/village.webp, and Nenek waves after this.
const WAVE_AFTER = 1.2;
const DUSK = 1.4;
// Over the head of Tala, and the left side of the head of Nenek. In meters.
const OVER = 1.45;
const HEAD = 0.24;
// "Tutup" hangs from the front edge of the counter, in front of the two. Its width in pixels.
const SIGN_HANGS: Spot = [0.25, -0.33];
const SIGN = 92;

export const backdropCamera = (model: Look3Model): Shot => ({
  ...camerasOf(model).wide,
  crop: CROP,
});

/** How dark the evening is. With reduced motion it is there at once. */
export const duskAt = (backdrop: Backdrop, seconds: number, still: boolean) =>
  backdrop === "closing" ? inOut(still ? 1 : ramp(seconds, 0, DUSK)) : 0;

export function backdropThings(
  model: Look3Model,
  backdrop: Backdrop,
  seconds: number,
  still: boolean,
): Array<Drawn3> {
  const titled = backdrop === "title";
  const round = (titled ? seconds + EVERY - WAVE_AFTER : seconds) % EVERY;
  // One still pose shows the cheer, but not a wave.
  const how = still
    ? Number(!titled)
    : Math.min(ramp(round, 0, 0.25), 1 - ramp(round, CHEER, CHEER + 0.4));
  const now = still ? 0 : seconds * FRAMES_PER_SECOND;
  const person = (
    name: string,
    who: number,
    at: Spot,
    act: Omit<Act, "how">,
    acts: boolean,
  ): Drawn3 => {
    const mood: Mood = backdrop === "closing" ? "calm" : "happy";
    return {
      part: present(model.people.get(name), name).part,
      rows: pose(model, name, { at, turn: -6 }, now + who * 13, [{ ...act, how: acts ? how : 0 }]),
      mood: !still && blinks(seconds + 1, who) ? "blink" : mood,
      moves: true,
    };
  };
  const cheers = backdrop === "cheer";
  // From frame 8 to 32 the arm just waves.
  const wave = { move: "Wave", frame: 8 + (now % 24) };
  return [
    // Only the arm away from Nenek, whose arms need the room.
    person("Tala", 0, TALA_AT, wave, cheers),
    person(
      ...(["Nenek", 1, NENEK_AT] as const),
      titled ? wave : { move: "Cheer", frame: now, repeats: true },
      titled || cheers,
    ),
    ...oyenOf(model, still ? 0 : seconds),
  ];
}

/** Where the bubble and the jar go, from the bottom left corner of the approved phone. */
export function resultLayout(
  model: Look3Model,
  { view, wide, stageLeft, lift }: Screen,
): ResultLayout {
  const matrix = viewProjection(backdropCamera(model), view);
  const [middle, edge] = SIGN_HANGS;
  const hangs = project(matrix, [middle, COUNTER, -edge], view);
  const place = ([x, y]: Spot, up: number) => {
    const at = project(matrix, [x, up, -y], view);
    return { left: at.x - stageLeft, bottom: view.height - at.y - lift };
  };
  // Beside the board.
  const left = wide ? 470 : 368;
  const [x, y] = NENEK_AT;
  return {
    bubble: {
      left,
      bottom: place(TALA_AT, OVER).bottom,
      width: place([x - HEAD, y], 1).left - left,
    },
    sign: { left: hangs.x - SIGN / 2, top: hangs.y },
    jar: { left, bottom: place([-1, -0.2], COUNTER).bottom, width: wide ? 84 : 62 },
  };
}
