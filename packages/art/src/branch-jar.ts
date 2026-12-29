import "./later-colors";
import { repainted } from "./bakery-jar";
import type { Drawing } from "./format";
import { jarFront } from "./jar";

// The batik brown lid of World 6. The pool, the back and the coins are those of jar.ts.
export const branchJarFront: Drawing = repainted(jarFront, {
  red: "sogan",
  "red-shade": "sogan-shade",
});
