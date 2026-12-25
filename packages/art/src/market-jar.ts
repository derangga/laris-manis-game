import type { Color, Drawing } from "./format";
import { jarFront } from "./jar";

// The pool, the glass and the coins are those of jar.ts. Only the lid is green.
const LID: ReadonlyMap<unknown, Color> = new Map([
  ["red", "tarp"],
  ["red-shade", "tarp-shade"],
]);

export const marketJarFront: Drawing = {
  ...jarFront,
  paths: jarFront.paths.map((path) => {
    const fill = LID.get(path.fill);
    return fill ? { ...path, fill } : path;
  }),
};
