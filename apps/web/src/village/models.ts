// Models as the game joins them (village.ts), read from disk for the tests and walks.ts.
import { addPerson, readLook3 } from "@laris/renderer/look3/model";
import type { Look3Model } from "@laris/renderer/look3/model";
import { present } from "../present";

export const modelFile = (name: string) =>
  Bun.file(new URL(`../world/${name}.glb`, import.meta.url)).arrayBuffer();

export async function readChain(...names: ReadonlyArray<string>): Promise<Look3Model> {
  let model: Look3Model | undefined;
  for (const name of names) {
    model = readLook3(await modelFile(name), model);
  }
  return present(model, "a model");
}

export const readMarket = () => readChain("village", "market-people", "market");

// The world as each player has it behind the counter: Bimo's file is added for him alone.
export async function behind(world: Look3Model) {
  const village = await readChain("village");
  const his = addPerson(world, village, await modelFile("bimo"));
  return [
    ["Tala", world],
    ["Bimo", his],
  ] as const;
}
// Each case once for each of the two: the child first, and their model last.
export const crossed = <const Case extends ReadonlyArray<unknown>>(
  children: Awaited<ReturnType<typeof behind>>,
  cases: ReadonlyArray<Case>,
) => children.flatMap(([child, model]) => cases.map((row) => [child, ...row, model] as const));
