// The 2D shop behind the title, for `?look=2d`. In its own file, so that nobody else downloads it.
import type { Drawing } from "@laris/art/format";
import { soySauce, egg } from "@laris/art/goods";
import { nenek } from "@laris/art/nenek";
import { Art } from "../art/Art";
import { at, Layers } from "../ui/layers";
import { Oyen } from "../ui/Oyen";
import type { Screen } from "../ui/screen";
import { shop } from "../ui/shop";

// One thing for sale, `width` wide, on its shadow.
function Goods(props: { drawing: Drawing; width: number }) {
  return (
    <div
      class="lm-shadowed"
      style={{ width: `${props.width}px`, height: `${(props.width * 80) / 78}px` }}
    >
      <span class="lm-pool title-pool" />
      <Art drawings={[props.drawing]} />
    </div>
  );
}

export function FlatTitle(props: { screen: Screen }) {
  const screen = () => props.screen;
  const wide = () => screen().wide;
  const lift = () => screen().lift;
  const behind = () => (wide() ? 106 : 98);
  const nenekWidth = () => (wide() ? 178 : 142);
  return (
    <>
      <Layers layers={shop(screen().view.width, screen().view.height, behind() + lift(), false)} />
      <div
        class="title-stage"
        style={{
          left: `${screen().stageLeft}px`,
          bottom: `${lift()}px`,
          width: `${screen().base.width}px`,
          height: `${screen().base.height}px`,
        }}
      >
        <div
          class="title-nenek"
          style={{
            left: `${wide() ? 556 : 432}px`,
            bottom: `${behind()}px`,
            width: `${nenekWidth()}px`,
            height: `${nenekWidth() * 1.3}px`,
          }}
        >
          <div class="lm-breathe title-breathe">
            <Layers layers={[at([nenek], 0, 0, nenekWidth() / 100)]} />
          </div>
        </div>
        <div
          class="title-goods"
          style={{ left: `${wide() ? 500 : 384}px`, bottom: `${wide() ? 40 : 38}px` }}
        >
          <Goods drawing={soySauce} width={wide() ? 60 : 48} />
          <Goods drawing={egg} width={wide() ? 60 : 48} />
        </div>
        <div
          class="lm-abs"
          style={{ right: `${wide() ? 44 : 18}px`, bottom: `${wide() ? 34 : 32}px` }}
        >
          <Oyen width={wide() ? 126 : 104} />
        </div>
      </div>
    </>
  );
}
