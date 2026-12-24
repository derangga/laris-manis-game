export function PriceTag(props: {
  /** null or nothing shows the question mark. */
  price?: number | null;
  /** 54px wide, for four or five items on a small phone. Fits two digits. */
  small?: boolean;
  /** Plays the short entrance when the price appears. */
  pop?: boolean;
}) {
  const hidden = () => props.price === null || props.price === undefined;
  return (
    <span
      class={[
        "lm lm-tag",
        {
          "lm-tag-small": props.small,
          "lm-tag-hidden": hidden(),
          "lm-pop": props.pop && !hidden(),
        },
      ]}
    >
      {props.price ?? "?"}
    </span>
  );
}
