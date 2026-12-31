// A browser may take the graphics of a canvas away, and give them back. The renderer builds itself
// again. This only tells the shift.
export function watchGraphics(
  canvas: EventTarget,
  // They may be gone already, taken on the map.
  lost: boolean,
  onChange: () => void,
) {
  let gone = lost;
  const onLost = () => {
    gone = true;
    onChange();
  };
  const onRestored = () => {
    gone = false;
    onChange();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  return {
    gone: () => gone,
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    },
  };
}
