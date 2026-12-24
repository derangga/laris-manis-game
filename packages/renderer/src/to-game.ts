type Size = { readonly width: number; readonly height: number };

// `root` is the layout size of the element that fills the window from its top left corner.
// Turned, that element is rotated 90 degrees clockwise, so its height is the window's width.
export function createToGame(root: Size, turned: boolean, view: Size) {
  // Takes a touch position in the browser window and returns design units.
  return (x: number, y: number) => {
    const across = turned ? y : x;
    const down = turned ? root.height - x : y;
    // Divided first, so the far edge lands exactly on the view size.
    return { x: (across / root.width) * view.width, y: (down / root.height) * view.height };
  };
}
