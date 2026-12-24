// Fullscreen and a landscape lock, where the browser has them. Call it inside a tap: only a tap may
// ask for fullscreen.
export function enterLandscape(
  page: { requestFullscreen?: () => Promise<void> } = document.documentElement,
  // TypeScript has no lock() on ScreenOrientation.
  orientation: { lock?: (to: "landscape") => Promise<void> } | undefined = screen.orientation,
) {
  const lock = () => void orientation?.lock?.("landscape").catch(() => {});
  // Android refuses a lock outside fullscreen, so it is asked again once fullscreen is in.
  void page.requestFullscreen?.().then(lock, () => {});
  lock();
}
