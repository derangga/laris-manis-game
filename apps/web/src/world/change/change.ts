// What a world with change adds to the shift screen. It loads with the world's set.
import type { Drawing } from "@laris/art/format";
import { cash, heldNotes } from "@laris/art/market-cash";
import { take } from "@laris/art/market-customers";
import { changeDue, totalOf } from "@laris/game/customer";
import type { Customer, Look } from "@laris/game/customer";
import type { Money } from "@laris/game/money";
import type { StageId } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import type { Layout } from "../../shift/layout";
import type { ChangeStep } from "../../shift/moments";
import type { PlaytestEvent } from "../../playtest/playtest";
import { play } from "../../sound/sound";
import type { PadKey } from "../../ui/NumberPad";
import { ChangeBlocks } from "./ChangeBlocks";
import { ChangeView, coins } from "./ChangeView";
import { changeGuide } from "./guide";
import { changeHelp } from "./help";
import { stepOf } from "./step";
import { keyed } from "./tray";
import type { Tray } from "./tray";

const heldByValue: Readonly<Record<number, Drawing>> = heldNotes;

// The open hands and the notes on the counter. Another world adds its own.
type Looks = {
  readonly hands: Partial<Record<Look, Drawing>>;
  readonly notes: Readonly<Record<number, Drawing>>;
};
const art: Looks = { hands: take, notes: cash };

// What the screen knows while change is given.
type Now = {
  readonly shift: { readonly customer: Customer };
  readonly tray: Tray;
  // A digit was typed while the drawer is open.
  readonly told: boolean;
  readonly hud: { readonly step: ChangeStep | undefined };
};

export const change = {
  View: ChangeView,
  stepOf,
  guide: changeGuide,
  // The pad works the tray, and only once the drawer is open.
  press(
    { tray, hud }: Now,
    key: PadKey,
    give: (pieces: Tray) => void,
    show: (changes: { tray: Tray; told: boolean }) => void,
  ) {
    const done = hud.step === "open" ? keyed(tray, key) : undefined;
    if (done?.kind === "give") {
      give(tray);
    } else if (done?.kind === "tray") {
      play("key");
      show(done);
    }
  },
  // The note in the customer's hand, in place of World 1's.
  held: heldByValue,
  art,
  sign: (stage: StageId): string => m.stage_market({ stage }),
  takeLabel: ({ payment }: Customer) => m.take_note({ value: Number(payment) }),
  padLabels: (step: ChangeStep | undefined) =>
    step === "open" ? { del: m.key_delete_money(), ok: m.key_ok_change() } : undefined,
  // The customer's line while change is given.
  said({ hud: { step }, told, shift }: Now) {
    if (!step) {
      return undefined;
    }
    if (step === "give") {
      return m.change_right();
    }
    if (told) {
      return m.change_drawer();
    }
    return shift.customer.changeMisses > 0 ? m.customer_again() : m.change_ask();
  },
  // What Nenek says while change is given, and her blocks.
  help: changeHelp,
  Blocks: ChangeBlocks,
  // The receipt while the change is counted, and once it is right.
  receipt({ shift: { customer }, tray, hud }: Now) {
    const right = customer.phase === "leaving";
    if (!right && hud.step !== "open") {
      return undefined;
    }
    const wrong = customer.changeMisses > 0 && tray.length === 0;
    const state = () => {
      if (right) {
        return "right";
      }
      return wrong ? "wrong" : "typing";
    };
    return {
      sum: `${customer.payment} − ${totalOf(customer.items)} =`,
      label: m.receipt_change(),
      typed: right ? changeDue(customer) : !wrong && coins(),
      state: state(),
    } as const;
  },
  // The change given, for the playtest log.
  log(
    // Passed in: the log reads the address of the page as it loads, which bun test has not.
    write: (event: PlaytestEvent) => void,
    sum: Pick<Extract<PlaytestEvent, { event: "change" }>, "customer" | "prices" | "total">,
    before: Customer,
    pieces: ReadonlyArray<Money>,
    right: boolean,
  ) {
    write({
      ...sum,
      event: "change",
      paid: Number(before.payment),
      answer: pieces.reduce<number>((all, piece) => all + piece, 0),
      try: before.changeMisses + 1,
      right,
    });
  },
  // The bag beside the note, and behind the counter while the drawer is open (mockup's numbers).
  bags({ wide, feet, front, view, counter, bag }: Layout) {
    const left = feet.x - front / 2;
    return {
      waiting: bag.waiting,
      given: { x: left - 14, y: view.height - (wide ? 70 : 62) },
      tucked: { x: left - (wide ? 34 : 30), y: view.height - 144 - counter },
    };
  },
};
