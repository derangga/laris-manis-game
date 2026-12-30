// The bubble of a customer of a branch.
import { OrderBubble } from "../order/Bubble";

// Two lines on a small phone: "Borong 35 gantungan" and "kunci, ya!".
const BOXES_WIDTH = 220;

export function BranchBubble(props: Parameters<typeof OrderBubble>[0]) {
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
  return (
    <OrderBubble shift={props.shift} layout={layout()}>
      {props.children}
    </OrderBubble>
  );
}
