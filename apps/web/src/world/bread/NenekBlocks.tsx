// Nenek's blocks, jumps and coins, in her bubble (design: MultiplyBlocks, JumpLine).
import type { Money } from "@laris/game/money";
import { For, Repeat, Show } from "solid-js";
import { m } from "../../paraglide/messages.js";
import type { Help, Drawing } from "../../shift/help";
import { Cash } from "../change/ChangeView";
import "./bread.css";

// Rows with a running total. The text under them says the result, so they are only a picture.
function MultiplyBlocks(props: { count: number; price: number; compact: boolean }) {
  // Full tens and a price of 10 show rows of ten.
  const size = () => (props.count >= 10 || props.price === 10 ? 10 : props.price);
  const rows = () => (props.count * props.price) / size();
  // A total stays below 50, so rows of ten never need a second column.
  const columns = () => (rows() > 5 ? 2 : 1);
  const perColumn = () => (columns() === 2 ? 5 : rows());
  const width = () => {
    if (props.compact) {
      return size() === 5 ? 5 : 6;
    }
    return size() === 10 ? 14 : 13;
  };
  return (
    <div class={["lm lm-times", { "lm-times-compact": props.compact }]} aria-hidden="true">
      <Repeat count={columns()}>
        {(column) => (
          <div class="lm-times-col">
            <Repeat
              count={Math.min(perColumn(), rows() - column * perColumn())}
              from={column * perColumn()}
            >
              {(row) => (
                <div class="lm-times-row">
                  <Repeat count={size()}>
                    {(i) => (
                      <span
                        class={["lm-times-block", { "lm-times-five": size() === 10 && i === 4 }]}
                        style={{
                          width: `${width()}px`,
                          background: `var(--block-${(row % 2) + 1})`,
                        }}
                      />
                    )}
                  </Repeat>
                  <span class="lm-times-n">{(row + 1) * size()}</span>
                </div>
              )}
            </Repeat>
          </div>
        )}
      </Repeat>
    </div>
  );
}

// A number line with a jump from each number to the next.
function JumpLine(props: { numbers: ReadonlyArray<number>; compact: boolean }) {
  // Over 100, as only World 5 counts, the numbers at the ends are wider.
  const long = () => (props.numbers.at(-1) ?? 0) > 100;
  const inset = () => (long() ? 17 : 12);
  const small = () => (long() ? 132 : 106);
  const width = () => (props.compact ? small() : 200);
  const x = (at: number) => inset() + ((width() - 2 * inset()) * at) / (props.numbers.length - 1);
  const said = () =>
    props.numbers.map(String).reduce((first, second) => m.jump_then({ first, second }));
  return (
    <div>
      <span class="lm-heard">{said()}</span>
      <svg
        class="lm-art"
        viewBox={`0 0 ${width()} 52`}
        width={width()}
        height="52"
        aria-hidden="true"
      >
        <path
          d={`M${inset()} 33H${width() - inset()}`}
          stroke="var(--ink)"
          stroke-width="3"
          stroke-linecap="round"
        />
        <For each={props.numbers.slice(1)}>
          {(to, i) => {
            const start = () => x(i());
            const end = () => x(i() + 1);
            return (
              <>
                <path
                  d={`M${start()} 27C${start() + 6} 14 ${end() - 8} 14 ${end() - 2} 24`}
                  fill="none"
                  stroke="var(--block-2)"
                  stroke-width="3"
                  stroke-linecap="round"
                />
                <path
                  d={`M${end() + 1} 28L${end() - 7} 25L${end() + 1} 19Z`}
                  fill="var(--block-2)"
                />
                <text
                  x={(start() + end()) / 2}
                  y="13"
                  text-anchor="middle"
                  font-size="16"
                  font-weight="900"
                  fill="var(--ink)"
                >
                  +{to - (props.numbers[i()] ?? 0)}
                </text>
              </>
            );
          }}
        </For>
        <For each={props.numbers}>
          {(value, i) => (
            <>
              <circle
                cx={x(i())}
                cy="33"
                r="4.5"
                fill={`var(--${i() === props.numbers.length - 1 ? "smile" : "paper"})`}
                stroke="var(--ink)"
                stroke-width="2"
              />
              <text
                x={x(i())}
                y="52"
                text-anchor="middle"
                font-size="17"
                font-weight="900"
                fill="var(--ink)"
              >
                {value}
              </text>
            </>
          )}
        </For>
      </svg>
    </div>
  );
}

function Drawn(props: { drawing: Drawing; compact: boolean }) {
  const rows = () => ("price" in props.drawing ? props.drawing : null);
  const jumps = () => ("jumps" in props.drawing ? props.drawing : null);
  return (
    <>
      <Show when={rows()}>
        {(sum) => (
          <MultiplyBlocks count={sum().count} price={sum().price} compact={props.compact} />
        )}
      </Show>
      <Show when={jumps()}>
        {(line) => <JumpLine numbers={line().jumps} compact={props.compact} />}
      </Show>
    </>
  );
}

// Four or five pieces from a 100 stand in two rows on a small phone, notes then coins.
function Give(props: { pieces: ReadonlyArray<Money>; fromHundred: boolean; compact: boolean }) {
  const many = () => props.pieces.length > 3;
  const tight = () => props.fromHundred && props.compact && !many();
  const width = (note: boolean) => {
    if (note) {
      return tight() ? 40 : 44;
    }
    return tight() ? 24 : 26;
  };
  const rows = () =>
    props.fromHundred && props.compact && many()
      ? [props.pieces.filter((piece) => piece >= 10), props.pieces.filter((piece) => piece < 10)]
      : [props.pieces];
  return (
    <>
      {/* The coins are pictures. A child who only listens needs the numbers. */}
      <span class="lm-heard">{props.pieces.join(", ")}</span>
      <For each={rows()}>
        {(row) => (
          <div
            class={[
              "nenek-give",
              {
                "nenek-give-many": !props.fromHundred && many(),
                "nenek-give-tight": tight(),
              },
            ]}
          >
            <For each={row}>{(piece) => <Cash value={piece} width={width(piece >= 10)} />}</For>
          </div>
        )}
      </For>
    </>
  );
}

/** Nothing until Nenek has a help of the bakery's own. */
export function NenekBlocks(props: { help: Help; compact: boolean }) {
  const own = () => (props.help.kind === "own" ? props.help : null);
  const jumps = () => {
    const drawing = own()?.drawing;
    return drawing && "jumps" in drawing ? drawing : undefined;
  };
  return (
    <Show when={own()}>
      {(help) => (
        <>
          <Show when={help().drawing}>
            {(drawing) => (
              <div class="nenek-drawing">
                <Drawn drawing={drawing()} compact={props.compact} />
              </div>
            )}
          </Show>
          <div class={["lm-blocks-text", { "nenek-under": !!help().drawing }]}>{help().text}</div>
          <Show when={jumps()?.give}>
            {(pieces) => (
              <Give
                pieces={pieces()}
                fromHundred={(jumps()?.jumps.at(-1) ?? 0) >= 100}
                compact={props.compact}
              />
            )}
          </Show>
        </>
      )}
    </Show>
  );
}
