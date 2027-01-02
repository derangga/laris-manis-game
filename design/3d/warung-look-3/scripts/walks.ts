// Who walks through what in the game. The game uses its own ways, so hits.py on the film is not enough.
// Writes every body of a played stage wherever someone moved, and hits_game.py checks them in Blender.
// Run from the folder of the project:
//   bun design/3d/warung-look-3/scripts/walks.ts /tmp/walks 1-2
// `end` in place of the stage checks the title and both results, and `end2` the results of the market.
// `bimo` as a last word puts him behind the counter in place of Tala.
//   $B -b --factory-startup design/3d/warung-look-3-light.blend -P design/3d/warung-look-3/scripts/hits_game.py -- /tmp/walks
// The market of stages 2-x has no scene file, and hits_game.py builds it itself:
//   $B -b --factory-startup -P design/3d/warung-look-3/scripts/hits_game.py -- /tmp/walks
import { OFFSETS, STRIDE } from "../../../../packages/renderer/src/look3/model";
import type { Part } from "../../../../packages/renderer/src/look3/model";
import type { Drawn3 } from "../../../../packages/renderer/src/look3/renderer";
import { ROWS } from "../../../../packages/renderer/src/look3/moves";
import { isStageId, STAGES } from "../../../../packages/game/src/stages";
import type { Stage } from "../../../../packages/game/src/stages";
import { layoutFor } from "../../../../apps/web/src/shift/layout";
import { played } from "../../../../apps/web/src/village/played";
import { backdropThings } from "../../../../apps/web/src/village/backdrop";
import { createThings } from "../../../../apps/web/src/village/things";
import { WARUNG } from "../../../../apps/web/src/village/places";
import { MARKET } from "../../../../apps/web/src/village/market-place";
import { behind, readChain, readMarket } from "../../../../apps/web/src/village/models";

const out = process.argv[2] ?? "/tmp/walks";
const root = new URL("../../../../", import.meta.url);
const asked = process.argv[3] ?? "1-2";
if (asked !== "end" && asked !== "end2" && !(isStageId(asked) && /^[12]-/.test(asked))) {
  throw new Error(`Not a stage of World 1 or 2: ${asked}`);
}
const market = asked === "end2" || asked.startsWith("2-");
const world = market ? await readMarket() : await readChain("village");
const model = process.argv.includes("bimo") ? (await behind(world))[1][1] : world;
// 1: the first customer needs help.
const ahead = process.argv[4] === "1" ? 1 : 0;
const { waiting } = (isStageId(asked) ? STAGES[asked] : {}) as Partial<Stage>;
const layout = layoutFor(844, 390, market ? 2 : 3, waiting);
const view = new DataView(model.vertices);

const cornersOf = ({ first, count }: Part) => {
  const indices = [...model.indices.subarray(first, first + count)];
  const corners = [...new Set(indices)];
  const places = new Map(corners.map((corner, i) => [corner, i]));
  return { corners, triangles: indices.map((index) => places.get(index)!) };
};
const names = new Map([...model.people].map(([name, { part }]) => [part, name]));
const shapes = new Map([...names].map(([part, name]) => [name, cornersOf(part)]));

// Each corner as the shader bends it, with Blender's axes.
const bent = (name: string, rows: Float32Array) =>
  shapes.get(name)!.corners.flatMap((corner) => {
    const at = corner * STRIDE;
    const [x, y, z] = [0, 4, 8].map((axis) => view.getFloat32(at + axis, true)) as [
      number,
      number,
      number,
    ];
    const place = [0, 0, 0];
    for (let i = 0; i < 4; i++) {
      const weight = view.getUint8(at + OFFSETS.weights + i) / 255;
      const bone = view.getUint8(at + OFFSETS.bones + i) * ROWS;
      for (let axis = 0; weight > 0 && axis < 3; axis++) {
        const [a = 0, b = 0, c = 0, d = 0] = rows.subarray(
          bone + axis * 4,
          bone + axis * 4 + 4,
        );
        place[axis]! += weight * (a * x + b * y + c * z + d);
      }
    }
    return [place[0]!, -place[2]!, place[1]!];
  });

const frames: Array<{ now: number; bodies: Array<string> }> = [];
const parts: Array<Float32Array> = [];
let before = new Map<string, readonly [number, number]>();
// Of a stage, or of the title and both results.
function* scenes(): Generator<{ now: number; drawn: Array<Drawn3> }> {
  if (!isStageId(asked)) {
    for (let now = 0; now < 7000; now += 40) {
      for (const backdrop of ["title", "cheer", "closing"] as const) {
        yield { now, drawn: backdropThings(model, backdrop, now / 1000, false) };
      }
    }
    return;
  }
  const things = createThings(model, asked, market ? MARKET : WARUNG);
  for (const { shift, moments, now } of played(40, asked, ahead)) {
    yield { now, drawn: things(layout, shift, moments, now, false) };
  }
}
for (const { now, drawn } of scenes()) {
  const bodies = drawn.flatMap(({ part, rows }) => {
    const name = names.get(part);
    return name ? [{ name, rows }] : [];
  });
  // The strolling ones never stand, so they count only every 30 cm.
  const moved = !isStageId(asked) || bodies.some(({ name, rows }) => {
    const [x, z] = before.get(name) ?? [99, 99];
    const far = Math.hypot((rows[3] ?? 0) - x, (rows[11] ?? 0) - z);
    return far > (name.startsWith("Villager") ? 0.3 : 0.05);
  });
  if (moved) {
    before = new Map(bodies.map(({ name, rows }) => [name, [rows[3] ?? 0, rows[11] ?? 0]]));
    frames.push({ now, bodies: bodies.map(({ name }) => name) });
    parts.push(...bodies.map(({ name, rows }) => Float32Array.from(bent(name, rows))));
  }
}
const sizes = Object.fromEntries(
  [...shapes].map(([name, { corners, triangles }]) => [name, { count: corners.length, triangles }]),
);
await Bun.write(`${out}/walks.json`, JSON.stringify({ frames, sizes, market }));
await Bun.write(`${out}/walks.bin`, new Blob(parts.map((part) => part.slice())));
console.log(`${frames.length} moments`);
