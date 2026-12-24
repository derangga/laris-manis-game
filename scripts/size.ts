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

// The chunk a child needs to play stage 1-1, loaded with import().
const PLAY = "src/shift/Play.tsx";

// The JavaScript of the entry and of a shift, with their static imports.
export function firstChunks(manifest: Manifest): Array<string> {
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
  if (!manifest[PLAY]) {
    throw new Error(`Not in the manifest: ${PLAY}, the chunk of stage 1-1`);
  }
  visit(PLAY);
  return [...seen].filter((file) => file.endsWith(".js"));
}

if (import.meta.main) {
  const dist = new URL("../apps/web/dist/", import.meta.url);
  const manifest: unknown = await Bun.file(new URL(".vite/manifest.json", dist)).json();
  if (!isManifest(manifest)) {
    throw new Error("The manifest is not one of vite's");
  }
  let total = 0;
  for (const file of firstChunks(manifest)) {
    total += gzipSync(await Bun.file(new URL(file, dist)).bytes()).length;
  }
  console.log(`JavaScript for stage 1-1: ${total} bytes gzipped, limit ${LIMIT} (100 * 1024)`);
  if (total > LIMIT) {
    process.exit(1);
  }
}
