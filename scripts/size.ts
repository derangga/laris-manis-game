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
// The village draws bodies with bones, shadows and pictures.
const VILLAGE_JS_LIMIT = 112 * 1024;

// The market adds the drawer, the tray and change to every shift of World 2.
const MARKET_JS_LIMIT = 144 * 1024;
const MARKET_VILLAGE_JS_LIMIT = 140 * 1024;

// The bakery adds the boxes, the trays of bread and the wedding to the change of the market.
const BAKERY_JS_LIMIT = 177 * 1024;
const BAKERY_VILLAGE_JS_LIMIT = 145 * 1024;

// The minimarket adds the belt, the shelf and the two queues.
const MINIMARKET_JS_LIMIT = 212 * 1024;
const MINIMARKET_VILLAGE_JS_LIMIT = 162 * 1024;

// The hypermarket adds the discounts and the rush. It has no 2D look.
const HYPERMARKET_VILLAGE_JS_LIMIT = 172 * 1024;

// A branch adds the percentages, and later the boxes and shells. It has no 2D look.
const BRANCH_VILLAGE_JS_LIMIT = 160 * 1024;

// A world's model, as Cloudflare sends it: gzipped.
export const MODEL_LIMIT = 200 * 1024;
// The village has a whole street in it, and people with bones and pictures.
const VILLAGE_LIMIT = 600 * 1024;

// The stall with its street and its people, two files that share one limit.
const MARKET_LIMIT = 560 * 1024;
const MARKET_MODEL = /(^|\/)market[-.]/;

// The first that fits: the name of a model of people starts with the name of its place.
const MODEL_LIMITS = [
  [/(^|\/)village[-.]/, VILLAGE_LIMIT],
  [MARKET_MODEL, MARKET_LIMIT],
  [/(^|\/)bakery-people[-.]/, 260 * 1024],
  [/(^|\/)bakery[-.]/, 360 * 1024],
  [/(^|\/)minimarket-people[-.]/, 260 * 1024],
  [/(^|\/)minimarket[-.]/, 360 * 1024],
  // One body more than the others: a customer who is two children.
  [/(^|\/)hypermarket-people[-.]/, 300 * 1024],
  [/(^|\/)hypermarket[-.]/, 360 * 1024],
  [/(^|\/)branch-people[-.]/, 260 * 1024],
  // A shop of one city of World 6.
  [/(^|\/)(bandung|yogya|bali|jakarta)[-.]/, 160 * 1024],
] as const;

// The sharp floor of a world, for a phone and for a tablet or a computer.
const GROUND_LIMIT = 250 * 1024;
const LARGE_GROUND_LIMIT = 400 * 1024;
export const groundLimit = (file: string): number =>
  /-ground-large[-.]/.test(file) ? LARGE_GROUND_LIMIT : GROUND_LIMIT;

// A still picture as wide as the screen, in the same two sizes.
const PICTURE = /(^|\/)(story-\d|scene-[a-z]+-\d|choose|village|turn)(-large)?-[\w-]{8}\.webp$/;
const PICTURE_LIMIT = 220 * 1024;
const LARGE_PICTURE_LIMIT = 300 * 1024;
export const pictureLimit = (file: string): number | undefined => {
  const found = PICTURE.exec(file);
  if (!found) {
    return undefined;
  }
  return found[3] ? LARGE_PICTURE_LIMIT : PICTURE_LIMIT;
};

// A build puts a hash behind the name.
export const modelLimit = (file: string): number =>
  MODEL_LIMITS.find(([name]) => name.test(file))?.[1] ?? MODEL_LIMIT;

// The chunks a child needs to play stage 1-1, loaded with import(): the shift, and the drawing of
// one look.
const PLAY = "src/shift/Play.tsx";
const LOOKS = {
  "2d": "src/shift/flat.ts",
  village: "src/village/village.ts",
};

// The JavaScript of the entry and of a shift in one look, with their static imports. `world`: and of
// the set of a later world, which only 2D draws from a second file.
export function chunksOf(
  manifest: Manifest,
  look: keyof typeof LOOKS,
  world?: "market" | "bakery" | "minimarket" | "hypermarket" | "branch",
): Array<string> {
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
  if (world) {
    visit(`src/world/${world}.ts`);
    if (look === "2d") {
      visit(`src/world/${world}-drawings.ts`);
    }
  }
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
  const check = (what: string, bytes: number, limit: number, sent = "gzipped") => {
    console.log(`${what}: ${bytes} bytes ${sent}, limit ${limit} (${limit / 1024} * 1024)`);
    tooLarge ||= bytes > limit;
  };
  for (const [stage, look, limit, world] of [
    ["1-1", "2d", LIMIT],
    ["1-1", "village", VILLAGE_JS_LIMIT],
    ["2-1", "2d", MARKET_JS_LIMIT, "market"],
    ["2-1", "village", MARKET_VILLAGE_JS_LIMIT, "market"],
    ["3-1", "2d", BAKERY_JS_LIMIT, "bakery"],
    ["3-1", "village", BAKERY_VILLAGE_JS_LIMIT, "bakery"],
    ["4-1", "2d", MINIMARKET_JS_LIMIT, "minimarket"],
    ["4-1", "village", MINIMARKET_VILLAGE_JS_LIMIT, "minimarket"],
    ["5-1", "village", HYPERMARKET_VILLAGE_JS_LIMIT, "hypermarket"],
    ["6-1", "village", BRANCH_VILLAGE_JS_LIMIT, "branch"],
  ] as const) {
    const sizes = await Promise.all(chunksOf(manifest, look, world).map(gzipped));
    const total = sizes.reduce((sum, size) => sum + size, 0);
    check(`JavaScript for stage ${stage} in ${look}`, total, limit);
  }
  let marketBytes = 0;
  for (const model of await modelsOf(dist)) {
    const bytes = await gzipped(model);
    check(`Model ${model}`, bytes, modelLimit(model));
    marketBytes += MARKET_MODEL.test(model) ? bytes : 0;
  }
  check("The two models of the market", marketBytes, MARKET_LIMIT);
  // A picture is sent as it is.
  for await (const picture of new Bun.Glob("**/*-ground*.webp").scan(fileURLToPath(dist))) {
    const { size } = Bun.file(new URL(picture, dist));
    check(`Picture ${picture}`, size, groundLimit(picture), "as sent");
  }
  for await (const picture of new Bun.Glob("**/*.webp").scan(fileURLToPath(dist))) {
    const limit = pictureLimit(picture);
    if (limit) {
      check(`Picture ${picture}`, Bun.file(new URL(picture, dist)).size, limit, "as sent");
    }
  }
  // A badge has the name of a map in the build, and a map is larger. A build does not change either.
  const badges = new URL("../apps/web/src/badge/", import.meta.url);
  for (const badge of new Bun.Glob("*.webp").scanSync(fileURLToPath(badges))) {
    const limit = badge.includes("-large") ? LARGE_PICTURE_LIMIT : PICTURE_LIMIT;
    check(`Badge ${badge}`, Bun.file(new URL(badge, badges)).size, limit, "as sent");
  }
  if (tooLarge) {
    process.exit(1);
  }
}
