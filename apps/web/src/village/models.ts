// Models as the game joins them (village.ts), read from disk for the tests and walks.ts.
import { readLook3 } from "@laris/renderer/look3/model";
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
