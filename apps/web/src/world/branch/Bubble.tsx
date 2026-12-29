// The bubble of a customer of a branch. With it, what Pak Dalang's puppet says.
import { mouseDeer } from "@laris/art/branch-marks";
import { Art } from "../../art/Art";
import { OrderBubble } from "../order/Bubble";
import { puppetSays } from "./puppet";

// Two lines on a small phone: "Borong 35 gantungan" and "kunci, ya!".
const BOXES_WIDTH = 220;
// A screen this low has no room under the bubble over the heads. There the puppet's bubble ends
// this far over the bottom.
const SHORT = 390;
const PUPPET_LOW = 116;

export function BranchBubble(props: Omit<Parameters<typeof OrderBubble>[0], "under">) {
  const line = () => puppetSays(props.shift);
  // A box order is wider, up to 5 from the edge of the scene.
  const layout = () => {
    const { bubble, wide, scene } = props.layout;
    return !wide && props.shift.customer.items[0]?.count
      ? {
          ...props.layout,
          bubble: { ...bubble, maxWidth: Math.min(BOXES_WIDTH, scene - 5 - bubble.x) },
        }
      : props.layout;
  };
  const low = () => !props.layout.wide && props.layout.view.height < SHORT;
  const puppet = () =>
    line() && (
      <p
        class={["lm branch-puppet", { "branch-puppet-low": low() }]}
        // Its place is counted from the bottom of the bubble's box, where that is over the heads.
        style={
          low() ? { bottom: `${PUPPET_LOW - (props.layout.bubble.bottom ?? 0)}px` } : undefined
        }
      >
        <Art drawings={[mouseDeer]} />
        <span>{line()}</span>
      </p>
    );
  return (
    <>
      <OrderBubble shift={props.shift} layout={layout()} under={low() ? undefined : puppet()}>
        {props.children}
      </OrderBubble>
      {low() && puppet()}
    </>
  );
}
