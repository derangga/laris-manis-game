import "./later-colors";
import { repainted } from "./bakery-jar";
import type { Drawing } from "./format";
import { jarFront } from "./jar";

// The purple lid of World 4. The pool, the back and the coins are those of jar.ts.
export const minimarketJarFront: Drawing = repainted(jarFront, {
  red: "purple",
  "red-shade": "purple-shade",
});
