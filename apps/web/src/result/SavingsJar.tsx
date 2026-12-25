import type { Drawing } from "@laris/art/format";
import { jarBack, jarCoins, jarFront, jarPool } from "@laris/art/jar";
import { star } from "@laris/art/stars";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";

export const jarDrawings = (coins: number): Array<Drawing> => [
  jarPool,
  jarBack,
  ...jarCoins.slice(0, coins),
  jarFront,
];

// Nenek's jar, one coin for each star of a world.
export function SavingsJar(props: { stars: number; width: number }) {
  const scale = () => props.width / 84;
  return (
    <div
      role="img"
      aria-label={m.jar_label({ stars: props.stars })}
      style={{
        position: "relative",
        width: `${props.width}px`,
        height: `${100 * scale()}px`,
      }}
    >
      {/* The pool of shade reaches past the jar's 84 x 100 box. */}
      <Art
        drawings={jarDrawings(props.stars)}
        style={{
          position: "absolute",
          left: `${-2 * scale()}px`,
          top: "0",
          width: `${103 * scale()}px`,
          height: `${108 * scale()}px`,
        }}
      />
      <div class="jar-count" style={{ bottom: `${Math.round(props.width * 0.56)}px` }}>
        <Art drawings={[star(18)]} style={{ width: "18px", height: "18px" }} />
        <span>{props.stars}/12</span>
      </div>
    </div>
  );
}
