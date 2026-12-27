import "./later-colors";
import { repainted } from "./bakery-jar";
import type { Drawing } from "./format";
import { jarFront } from "./jar";

// The orange lid of World 5. The pool, the back and the coins are those of jar.ts.
export const hypermarketJarFront: Drawing = repainted(jarFront, {
  red: "orange",
  "red-shade": "orange-shade",
});
