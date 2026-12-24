// The cached file that answers a request, or nothing when the request goes to the network.
export function answerFor(
  request: { method: string; mode: string; url: string },
  origin: string,
  files: ReadonlySet<string>,
): string | undefined {
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== origin) {
    return;
  }
  // Only the game has a page here. /api, /auth, /ws and every other address go to the network.
  if (request.mode === "navigate") {
    return url.pathname === "/" || url.pathname === "/index.html" ? "/" : undefined;
  }
  return files.has(url.pathname) ? url.pathname : undefined;
}
