import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

// The fields read here, so the root needs no dependency on vite.
type Manifest = Record<
  string,
  { file: string; isEntry?: boolean; imports?: Array<string>; dynamicImports?: Array<string> }
>;

const isChunk = (value: unknown): value is Manifest[string] =>
  value !== null && typeof value === "object" && "file" in value && typeof value.file === "string";

const isManifest = (value: unknown): value is Manifest =>
  value !== null && typeof value === "object" && Object.values(value).every(isChunk);

export const LIMIT = 100 * 1024;
// Stage 1-2 in the village draws bodies with bones, shadows and pictures.
const VILLAGE_JS_LIMIT = 112 * 1024;

// A world's model, as Cloudflare sends it: gzipped.
export const MODEL_LIMIT = 200 * 1024;
// The village has a whole street in it, and people with bones and pictures.
const VILLAGE_LIMIT = 600 * 1024;

// A build puts a hash behind the name.
export const modelLimit = (file: string): number =>
  /(^|\/)village[-.]/.test(file) ? VILLAGE_LIMIT : MODEL_LIMIT;

// The chunks a child needs to play stage 1-1, or 1-2 in the village, loaded with import(): the shift, and the drawing of one
// look.
const PLAY = "src/shift/Play.tsx";
const LOOKS = {
  "2d": "src/shift/flat.ts",
  "3d": "src/shift3d/solid.ts",
  village: "src/village/village.ts",
};

// The JavaScript of the entry and of a shift in one look, with their static imports.
export function chunksOf(manifest: Manifest, look: keyof typeof LOOKS): Array<string> {
  const seen = new Set<string>();
  const visit = (key: string) => {
    const chunk = manifest[key];
    if (!chunk) {
      throw new Error(`Not in the manifest: ${key}`);
    }
    if (seen.has(chunk.file)) {
      return;
    }
    seen.add(chunk.file);
    chunk.imports?.forEach(visit);
  };
  for (const [key, chunk] of Object.entries(manifest)) {
    if (chunk.isEntry) {
      visit(key);
    }
  }
  if (seen.size === 0) {
    throw new Error("The manifest has no entry");
  }
  visit(PLAY);
  visit(LOOKS[look]);
  return [...seen].filter((file) => file.endsWith(".js"));
}

// Every model of a build, by its path in it.
export async function modelsOf(dist: URL): Promise<Array<string>> {
  const models = await Array.fromAsync(new Bun.Glob("**/*.glb").scan(fileURLToPath(dist)));
  if (models.length === 0) {
    throw new Error("The build has no .glb");
  }
  return models.toSorted();
}

if (import.meta.main) {
  const dist = new URL("../apps/web/dist/", import.meta.url);
  const manifest: unknown = await Bun.file(new URL(".vite/manifest.json", dist)).json();
  if (!isManifest(manifest)) {
    throw new Error("The manifest is not one of vite's");
  }
  const gzipped = async (file: string) =>
    gzipSync(await Bun.file(new URL(file, dist)).bytes()).length;
  let tooLarge = false;
  const check = (what: string, bytes: number, limit: number) => {
    console.log(`${what}: ${bytes} bytes gzipped, limit ${limit} (${limit / 1024} * 1024)`);
    tooLarge ||= bytes > limit;
  };
  for (const [look, stage, limit] of [
    ["2d", "1-1", LIMIT],
    ["3d", "1-1", LIMIT],
    ["village", "1-2", VILLAGE_JS_LIMIT],
  ] as const) {
    const sizes = await Promise.all(chunksOf(manifest, look).map(gzipped));
    const total = sizes.reduce((sum, size) => sum + size, 0);
    check(`JavaScript for stage ${stage} in ${look}`, total, limit);
  }
  for (const model of await modelsOf(dist)) {
    check(`Model ${model}`, await gzipped(model), modelLimit(model));
  }
  if (tooLarge) {
    process.exit(1);
  }
}
