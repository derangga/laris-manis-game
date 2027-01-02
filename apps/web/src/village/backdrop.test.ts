import { describe, expect, test } from "bun:test";
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Vec3 } from "@laris/renderer/3d/math";
import { OFFSETS, STRIDE } from "@laris/renderer/look3/model";
import { pointOn } from "@laris/renderer/look3/moves";
import type { Drawn3 } from "@laris/renderer/look3/renderer";
import { screenFor } from "../ui/screen";
import { duskAt, backdropCamera, resultLayout, backdropThings } from "./backdrop";
import { partOf } from "./figures";
import { behind, readChain, readMarket } from "./models";

const village = await readChain("village");
// The title is always of World 1, and the results are of the world of the shift.
const market = await readMarket();
const inWorld = async (name: string, world: typeof village) =>
  (await behind(world)).map(([child, model]) => [`${name} with ${child}`, model] as const);

describe.each([
  ...(await inWorld("the village", village)),
  ...(await inWorld("the market", market)),
])("behind %s", (_, model) => {
  const view = new DataView(model.vertices);
  const camera = backdropCamera(model);

  // The corners of a body as it is drawn, each with its strongest bone.
  const cornersOf = ({ part, rows }: Drawn3) =>
    [...new Set(model.indices.subarray(part.first, part.first + part.count))].map((corner) => {
      const at = corner * STRIDE;
      const place: Vec3 = [
        view.getFloat32(at, true),
        view.getFloat32(at + 4, true),
        view.getFloat32(at + 8, true),
      ];
      const bones = [0, 1, 2, 3].toSorted(
        (a, b) => view.getUint8(at + OFFSETS.weights + b) - view.getUint8(at + OFFSETS.weights + a),
      );
      const bone = rows.length > 12 ? view.getUint8(at + OFFSETS.bones + bones[0]!) : 0;
      return { bone: model.bones[bone]!.name, at: pointOn(rows, bone, place) };
    });

  test("the picture stays inside what the model holds", () => {
    const { zoom, right } = camera.crop!;
    expect(1 / zoom + Math.abs(right)).toBeLessThanOrEqual(1);
  });

  describe.each([
    [640, 360],
    [844, 390],
    [932, 430],
    [1024, 768],
  ])("%i x %i", (width, height) => {
    const screen = screenFor(width, height);
    const { view: size, stageLeft, lift, wide } = screen;
    const matrix = viewProjection(camera, size);
    const { bubble, jar, sign } = resultLayout(model, screen);
    // From the bottom left corner of the approved phone, like the layout.
    const boxOf = (points: ReturnType<typeof cornersOf>) => {
      const places = points.map(({ at }) => project(matrix, at, size));
      const xs = places.map(({ x }) => x - stageLeft);
      const ys = places.map(({ y }) => size.height - y - lift);
      return {
        left: Math.min(...xs),
        right: Math.max(...xs),
        bottom: Math.min(...ys),
        top: Math.max(...ys),
      };
    };
    const frames = Array.from({ length: 24 }, (_, i) =>
      backdropThings(model, "cheer", 1 + i / 24, false),
    );
    const [talas, neneks] = [0, 1].map((who) => frames.map((frame) => cornersOf(frame[who]!)));
    const heads = (bodies: typeof talas) =>
      boxOf(bodies!.flat().filter(({ bone }) => bone === "head"));
    const all = (bodies: typeof talas) => boxOf(bodies!.flat());

    test("the board, the bubble and the jar cover no face and no hand", () => {
      // Stall: the right side of the board, and of the buttons under it.
      const board = wide ? 464 : 364;
      for (const bodies of [talas, neneks]) {
        expect(all(bodies).left).toBeGreaterThan(board);
        expect(heads(bodies).right).toBeLessThan(size.width - stageLeft);
      }
      expect(bubble.left).toBeGreaterThan(board);
      expect(bubble.bottom).toBeGreaterThan(all(talas).top);
      // The tail reaches 16 out of it.
      expect(bubble.left + bubble.width).toBeLessThan(heads(neneks).left + 16);
      // "Mulai dari angka terbesar, ya." has three rows of 20 here, under the edge of the screen.
      expect(bubble.width).toBeGreaterThan(130);
      expect(bubble.bottom + 3 * 20 + 23).toBeLessThan(size.height - lift);
      expect(jar.left).toBeGreaterThan(board);
      expect(jar.left + jar.width).toBeLessThan(heads(talas).left);
      // "Tutup" is 92 x 56, under every face and in the picture.
      expect(size.height - sign.top - lift).toBeLessThan(heads(talas).bottom);
      expect(sign.top + 56).toBeLessThan(size.height);
      expect(sign.left - stageLeft).toBeGreaterThan(board);
      expect(jar.bottom + (jar.width * 100) / 84).toBeLessThan(bubble.bottom);
    });

    test("the logo covers nobody at the title", () => {
      // TitleScreen: the logo's right side, and 12 more for the swing.
      const logo = wide ? 474 : 376;
      for (let time = 0; time < 7; time += 0.1) {
        const [tala, nenek] = backdropThings(model, "title", time, false);
        for (const body of [tala!, nenek!]) {
          expect(boxOf(cornersOf(body)).left).toBeGreaterThan(logo + 12);
        }
      }
    });

    test("Oyen is in the picture, and hides nobody's face", () => {
      const oyen = boxOf(
        frames.flatMap((frame) =>
          ["Oyen", "Oyen_Tail"].flatMap((name) =>
            cornersOf(frame.find(({ part }) => part === partOf(model, name))!),
          ),
        ),
      );
      expect(oyen.right).toBeLessThan(size.width - stageLeft);
      expect(oyen.left).toBeGreaterThan(heads(neneks).right);
    });
  });

  test("the title starts as its still picture, and then Nenek waves", () => {
    const at = (time: number, still: boolean) =>
      backdropThings(model, "title", time, still).map(({ rows, mood }) => [mood, ...rows].join());
    expect(at(0, false)).toEqual(at(0, true));
    expect(at(2, false)[1]).not.toEqual(at(2, true)[1]!);
  });

  test("with reduced motion nobody moves, and the evening is there at once", () => {
    for (const backdrop of ["title", "cheer", "closing"] as const) {
      const [first, later] = [0, 1.3].map((time) =>
        backdropThings(model, backdrop, time, true).map(({ rows, mood }) => [mood, ...rows].join()),
      );
      expect(later).toEqual(first);
    }
    expect(duskAt("closing", 0, true)).toBe(1);
    expect(duskAt("closing", 0, false)).toBe(0);
    expect(duskAt("closing", 9, false)).toBe(1);
    expect(duskAt("cheer", 9, false)).toBe(0);
  });
});
