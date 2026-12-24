// A new tap aborts the lock that an older one waits for.
let newest = 0;

// Fullscreen and a landscape lock, where the browser has them. Call it inside a tap: only a tap may
// ask for fullscreen. Resolves to false when the browser cannot lock landscape.
export function enterLandscape(
  page: { requestFullscreen?: () => Promise<void> } = document.documentElement,
  // TypeScript has no lock() on ScreenOrientation.
  orientation: { lock?: (to: "landscape") => Promise<void> } | undefined = screen.orientation,
): Promise<boolean> {
  const tap = ++newest;
  const lock = async () => {
    if (!orientation?.lock) {
      return false;
    }
    return orientation.lock("landscape").then(
      () => true,
      () => false,
    );
  };
  // Android refuses a lock outside fullscreen, so it is asked again once fullscreen is in.
  const inFullscreen = page.requestFullscreen?.().then(lock, () => false);
  return Promise.all([lock(), inFullscreen]).then(
    // The newest tap decides, so an older one is not a no.
    (locked) => tap !== newest || locked.includes(true),
  );
}
