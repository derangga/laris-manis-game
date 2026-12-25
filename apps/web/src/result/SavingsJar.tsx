import type { Drawing, Path } from "@laris/art/format";
import { jarBack, jarCoins, jarFront, jarPool } from "@laris/art/jar";
import { star } from "@laris/art/stars";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import type { AwningColor } from "../world/set";

// The front of the warung's jar, with the lid in a world's color.
function frontIn(color: AwningColor): Drawing {
  const lid = new Map<Path["fill"], Path["fill"]>([
    ["red", color],
    ["red-shade", `${color}-shade`],
  ]);
  return {
    ...jarFront,
    paths: jarFront.paths.map((path) => {
      const fill = lid.get(path.fill);
      return fill ? { ...path, fill } : path;
    }),
  };
}

export const jarDrawings = (coins: number, color: AwningColor = "red"): Array<Drawing> => [
  jarPool,
  jarBack,
  ...jarCoins.slice(0, coins),
  frontIn(color),
];

// Nenek's jar, one coin for each star of a world.
export function SavingsJar(props: { stars: number; width: number; color?: AwningColor }) {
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
        drawings={jarDrawings(props.stars, props.color)}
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
