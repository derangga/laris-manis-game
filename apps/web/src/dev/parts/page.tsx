import { createSignal, For } from "solid-js";
import { AnswerBlocks } from "../../ui/AnswerBlocks";
import { Button } from "../../ui/Button";
import { NumberPad } from "../../ui/NumberPad";
import type { PadKey } from "../../ui/NumberPad";
import { PatienceBar } from "../../ui/PatienceBar";
import { PauseButton } from "../../ui/PauseButton";
import { PriceTag } from "../../ui/PriceTag";
import { Receipt } from "../../ui/Receipt";
import type { ReceiptState } from "../../ui/Receipt";
import { SpeechBubble } from "../../ui/SpeechBubble";
import { StageSign } from "../../ui/StageSign";
import { StatusPill } from "../../ui/StatusPill";

// The backgrounds of design/parts/<Part>/preview.html, to compare with design/pictures.
const CSS = `
  main { display: flex; flex-direction: column; align-items: flex-start; gap: 16px; padding: 16px; }
  section { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; padding: 16px;
    border-radius: 12px; background: var(--cream); }
  h2 { width: 100%; margin: 0; font: 16px system-ui, sans-serif; }
  .wood { background: linear-gradient(180deg, var(--wood-far), var(--wood-mid) 35%, var(--wood-near)); }
  .wall { background: var(--shop-wall); }
  .sky { align-items: flex-start; gap: 40px;
    background: linear-gradient(180deg, var(--sky-top), var(--sky-low)); }
  .dark { --lm-focus: var(--yellow); background: var(--panel); color: var(--paper); }
  .receipts { display: grid; grid-template-columns: 203px 203px; gap: 24px 20px; }
  .receipts h2 { grid-column: 1 / -1; }
`;

/** The panel as a player uses it. The total of 3 + 4 + 5 is 12. */
function Panel() {
  const [typed, setTyped] = createSignal("");
  const [state, setState] = createSignal<ReceiptState>("typing");
  const onKey = (key: PadKey) => {
    if (key === "ok") {
      const right = typed() === "12";
      setState(right ? "right" : "wrong");
      if (!right) {
        setTyped("");
      }
      return;
    }
    setState("typing");
    setTyped((t) => {
      const longer = t.length < 2 ? t + key : t;
      return key === "del" ? t.slice(0, -1) : longer;
    });
  };
  return (
    <div class="lm lm-panel" style={{ height: "360px" }}>
      <Receipt prices={[3, 4, 5]} typed={typed()} state={state()} />
      <NumberPad canCheck={typed() !== "" && state() !== "right"} onKey={onKey} />
    </div>
  );
}

export default function PartsPage() {
  const [last, setLast] = createSignal("-");
  const [checked, setChecked] = createSignal(false);
  return (
    <main>
      <style>{CSS}</style>
      <section>
        <h2>Button</h2>
        <Button onClick={() => setLast("Lanjut")}>Lanjut</Button>
        <Button onClick={() => setLast("Main lagi")}>Main lagi</Button>
        <Button disabled>Pilih</Button>
        <span>Last tap: {last()}</span>
      </section>
      <section class="wall">
        <h2>PauseButton</h2>
        <PauseButton />
      </section>
      <section class="wall">
        <h2>StageSign</h2>
        <StageSign>Warung 1-2</StageSign>
        <StageSign>Pasar 2-1</StageSign>
      </section>
      <section class="wall">
        <h2>StatusPill</h2>
        <StatusPill icon="bag" label="1 dari 4 pelanggan terlayani">
          1/4
        </StatusPill>
        <StatusPill icon="clock" label="Sisa waktu 1 menit 24 detik">
          1:24
        </StatusPill>
      </section>
      <section class="wood" style={{ gap: "28px" }}>
        <h2>PatienceBar</h2>
        <For each={[92, 48, 20]}>{(value) => <PatienceBar value={value} />}</For>
        <PatienceBar value={70} small />
      </section>
      <section class="wood">
        <h2>PriceTag</h2>
        <PriceTag />
        <PriceTag price={7} />
        <PriceTag price={18} />
        <PriceTag price={5} small />
        <PriceTag small />
        <PriceTag price={checked() ? 12 : null} pop />
        <Button onClick={() => setChecked((c) => !c)}>Cek harga</Button>
      </section>
      <section class="sky">
        <h2>AnswerBlocks, and narrow blocks for a price of 8</h2>
        <SpeechBubble speaker="nenek">
          <AnswerBlocks prices={[3, 4, 5]}>Jumlahnya 12. Ketik 12, ya!</AnswerBlocks>
        </SpeechBubble>
        <SpeechBubble speaker="nenek">
          <AnswerBlocks prices={[3, 4, 5, 5, 2]}>Ketik 19, ya!</AnswerBlocks>
        </SpeechBubble>
        <SpeechBubble speaker="nenek">
          <AnswerBlocks prices={[8, 10]} compact>
            Ketik 18, ya!
          </AnswerBlocks>
        </SpeechBubble>
      </section>
      <section class="dark receipts">
        <h2>Receipt</h2>
        <Receipt prices={[3, null, null]} />
        <Receipt prices={[3, 4, 5]} typed="12" />
        <Receipt prices={[3, 4, 5]} state="wrong" />
        <Receipt prices={[3, 4, 5]} typed="12" state="right" />
        <Receipt prices={[3, 4, 5, 5]} />
        <Receipt prices={[3, 4, 5, 5, 2]} typed="19" state="right" />
      </section>
      <section class="dark">
        <h2>NumberPad, Oke off and on</h2>
        <For each={[false, true]}>
          {(canCheck) => (
            <div class="lm lm-panel" style={{ height: "262px" }}>
              <NumberPad canCheck={canCheck} onKey={setLast} />
            </div>
          )}
        </For>
      </section>
      <section class="wall">
        <h2>Panel at 640 x 360. Type 12 and tap Oke.</h2>
        <Panel />
      </section>
    </main>
  );
}
