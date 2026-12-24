import { gzipSync } from "node:zlib";

// The fields read here, so the root needs no dependency on vite.
type Manifest = Record<
  string,
  { file: string; isEntry?: boolean; imports?: string[]; dynamicImports?: string[] }
>;

export const LIMIT = 100 * 1024;

// shortcut: counts only the entry and its static imports, add stage 1-1's own chunk when it loads with import().
export function entryChunks(manifest: Manifest): string[] {
  const seen = new Set<string>();
  const visit = (key: string) => {
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Not in the manifest: ${key}`);
    if (seen.has(chunk.file)) return;
    seen.add(chunk.file);
    chunk.imports?.forEach(visit);
  };
  for (const [key, chunk] of Object.entries(manifest)) if (chunk.isEntry) visit(key);
  if (seen.size === 0) throw new Error("The manifest has no entry");
  return [...seen].filter((file) => file.endsWith(".js"));
}

if (import.meta.main) {
  const dist = new URL("../apps/web/dist/", import.meta.url);
  const manifest: Manifest = await Bun.file(new URL(".vite/manifest.json", dist)).json();
  let total = 0;
  for (const file of entryChunks(manifest)) {
    total += gzipSync(await Bun.file(new URL(file, dist)).bytes()).length;
  }
  console.log(`Entry JavaScript: ${total} bytes gzipped, limit ${LIMIT} (100 * 1024)`);
  if (total > LIMIT) process.exit(1);
}
