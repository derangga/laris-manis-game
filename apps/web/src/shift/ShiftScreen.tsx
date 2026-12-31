import { apply, DRAWER } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import { changeDue, currentLine, isReady, totalOf } from "@laris/game/customer";
import { money } from "@laris/game/money";
import type { Money } from "@laris/game/money";
import { outcome } from "@laris/game/progress";
import type { Outcome } from "@laris/game/progress";
import { expire, isOver, start, stopTimer } from "@laris/game/shift";
import type { Seat, Shift, ShiftOptions } from "@laris/game/shift";
import { tapHand } from "@laris/art/icons";
import { STAGES } from "@laris/game/stages";
import type { ItemKind, Stage, StageId } from "@laris/game/stages";
import { hit } from "@laris/renderer/hit";
import { createToGame } from "@laris/renderer/to-game";
import { createEffect, createSignal, flush, For, onSettled, Show, untrack } from "solid-js";
import { Art } from "../art/Art";
import { offer } from "../dev/panel/hooks";
import type { Offers } from "../dev/panel/hooks";
import { m } from "../paraglide/messages.js";
import { record } from "../playtest/playtest";
import { present } from "../present";
import { duckMusic, play, playMusic } from "../sound/sound";
import { blocked, gameSize, turned, watchTurn } from "../turn/portrait";
import { AnswerBlocks } from "../ui/AnswerBlocks";
import { NumberPad } from "../ui/NumberPad";
import type { PadKey } from "../ui/NumberPad";
import { PaidAmount } from "../ui/PaidAmount";
import { patienceLevel } from "../ui/patience";
import { PatienceBar } from "../ui/PatienceBar";
import { PauseButton } from "../ui/PauseButton";
import { PriceTag } from "../ui/PriceTag";
import { Receipt } from "../ui/Receipt";
import type { ReceiptState } from "../ui/Receipt";
import { SpeechBubble } from "../ui/SpeechBubble";
import { StageSign } from "../ui/StageSign";
import { StatusPill } from "../ui/StatusPill";
import { setFor } from "../world/load";
import { createClock, createDeadline } from "./clock";
import { Countdown } from "./Countdown";
import { endingOf } from "./ending";
import { watchGraphics } from "./graphics";
import { guideFor } from "./guide";
import { answerLine, helpFor, isHelping, priceSaid } from "./help";
import { SMALLEST, targetsOf } from "./layout";
import type { Rect } from "./layout";
import {
  beforeTap,
  cuesAfter,
  dueCues,
  hasLeft,
  helloCue,
  hudOf,
  isNewCustomer,
  isStocked,
  isWaiting,
  observe,
} from "./moments";
import type { Moments } from "./moments";
import { PauseDialog } from "./PauseDialog";
import { queued, waitingNow } from "./people";
import "./shift.css";
import { dropSolid, freeSolid, onlySolid, viewFor } from "./view";
import type { Screen } from "./view";
import { createWakeLock } from "./wake-lock";

// How long one of two queues takes to walk off the floor of a 3D view.
const EXIT_MS = 1200;
// The longest total that fits the answer box.
const DIGITS = 3;
// A pressed item stays up this long.
const PRESS_MS = 120;
// How long lost graphics are waited for.
const GRAPHICS_MS = 5000;
const DIGIT_KEYS: ReadonlyArray<PadKey> = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

const box = ({ x, y, width, height }: Rect) => ({
  left: `${x}px`,
  top: `${y}px`,
  width: `${width}px`,
  height: `${height}px`,
});

// The order at the counter, for the playtest log.
const sumOf = ({ index, customer }: Shift) => ({
  customer: index + 1,
  prices: customer.items.flatMap(({ price, count = 1 }) =>
    Array.from({ length: count }, () => price),
  ),
  total: totalOf(customer.items),
});

// Two queues, and nobody is served yet.
const choosing = ({ customer }: Shift) => customer.phase === "choosing";

const noDraw = () => {};

// A tap is handled on pointerdown. A keyboard or a screen reader only clicks, with no count.
const onClick = (action: () => void) => (event: MouseEvent) => {
  if (event.detail === 0) {
    action();
  }
};

const isItem = (target: number | string): target is number => typeof target === "number";

// The game loop reads `state`, not the signal: a signal read lags its write.
export function ShiftScreen(props: {
  stage: StageId;
  // `timer` may turn false in the middle of a shift.
  options: ShiftOptions;
  seed: number;
  // Runs the game clock faster or slower, for dev.
  speed?: number;
  // Called once, when the shift is over and everyone has gone home. It saves the shift.
  onOver: (outcome: Outcome) => void;
  // Then, or at the end of the profit report: on to the results.
  onEnd: () => void;
  // The 3D view could not draw, and the 2D one is in: the same shift starts again.
  onNoSolid: () => void;
  // It could not draw, and the stage has no 2D view.
  onNoPicture: () => void;
  // From the pause dialog. Neither one ends the shift with a result.
  onRestart: () => void;
  onMap: () => void;
}) {
  // Read once: a new shift needs a new screen.
  const { stage, seed, speed = 1 } = props;
  // Only a stage whose set is in is shown.
  const set = present(setFor(stage), "the set of the stage");
  // 2D or 3D, chosen before the shift opens and kept for all of it.
  const shiftView = viewFor(stage);
  const nameOf = (kind: ItemKind) => present(set.goods[kind], "the name of an item").name();
  const clock = createClock(speed);
  const ChangeView = set.change?.View;
  const ChangeBlocks = set.change?.Blocks;
  const OrderView = set.order?.View;
  const OrderBubble = set.order?.Bubble;
  const OrderBlocks = set.order?.Blocks;
  const wedding = set.wedding?.(stage);
  const Cake = wedding?.Cake;
  // The 3D look has its own pictures of the bread, and the cake is on its canvas.
  const solid = !!shiftView.solid;
  const orderArt = () =>
    present((solid && set.order?.solidArt) || set.order?.art, "the pictures of the order");
  const { waiting, queues }: Stage = STAGES[stage];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // What only a stage with two queues has.
  const two = queues ? set.order?.queues : undefined;
  const line = two?.lineUp(
    record,
    reducedMotion,
    shiftView.solid && { exitMs: EXIT_MS, walkMs: shiftView.walkMs },
  );
  const QueueView = two?.View;
  // The sum to solve now, for the playtest log.
  const lineSum = (shift: Shift) => set.order?.sum(shift) ?? sumOf(shift);
  // Held from the start and from "continue", its countdown too, until a pause or the end.
  const wake = createWakeLock(navigator.wakeLock);
  const startedAt = clock.now();
  const moments: Moments = {
    pressed: new Map(),
    arrivedAt: startedAt,
    stepOf: set.change?.stepOf,
    line,
  };
  const first = start(
    stage,
    // A copy, because start() reads the fields outside untrack().
    untrack(() => ({ ...props.options })),
    seed,
    startedAt,
  );
  line?.observe(undefined, first, startedAt);
  // During the choice nobody is served: no sum to log, and nobody to say hello.
  if (!choosing(first)) {
    record({ event: "sum", ...lineSum(first) });
  }
  const initial = {
    shift: first,
    typed: "",
    // The coins and notes picked for the change.
    tray: [] as ReadonlyArray<Money>,
    // A digit was typed while the drawer is open.
    told: false,
    hud: hudOf(first, moments, startedAt, reducedMotion.matches),
  };
  let state = initial;
  let cues = choosing(first) ? [] : [helloCue(first, startedAt)];
  const size = gameSize();
  let liveLayout = shiftView.layoutFor(
    size.width,
    size.height,
    first.customer.items.length,
    waiting,
    !!Cake,
  );
  // Set once the canvas can draw.
  let screen: Screen | undefined;

  const [view, setView] = createSignal(initial);
  const [layout, setLayout] = createSignal(liveLayout);
  const [blind, setBlind] = createSignal(false);
  // The price that was just checked. A screen reader hears it, wherever its focus is.
  // An object, because two items may have the same name and price, and both are said.
  const [newPrice, setNewPrice] = createSignal<{ said: string }>();
  // The game clock stands whenever this is not "no", and the handlers ask the clock.
  // "waiting" stands without a dialog, until the page can be seen in landscape, with its graphics.
  type Halt = "no" | "paused" | "counting" | "waiting";
  const [halt, setHalt] = createSignal<Halt>("no");
  // The same, read by the handlers: a signal read lags its write.
  let halted: Halt = "no";
  const stand = (next: Halt) => {
    halted = next;
    setHalt(next);
  };
  let root!: HTMLElement;
  // The box inside the safe areas, which is what the game may use.
  let fit!: HTMLDivElement;
  const canvas = shiftView.solid?.canvas ?? document.createElement("canvas");
  // Draws the current state now. Set once the renderer is there.
  let draw = noDraw;
  // Set once the renderer is there, and then tells when the browser takes its graphics away.
  let graphics: ReturnType<typeof watchGraphics> | undefined;
  let graphicsLimit: ReturnType<typeof setTimeout> | undefined;
  // Not watching yet counts as gone: handlers run only after open(), so none is watching only when
  // the canvas never drew.
  const lost = () => graphics?.gone() !== false;
  // Set while this shift has given up on 3D. `next`: what follows, once the 2D download has ended.
  type GivenUp = { next?: () => void };
  let givenUp: GivenUp | undefined;
  // While that download runs.
  const [fetching, setFetching] = createSignal(false);

  const relayout = () => {
    const { length } = state.shift.customer.items;
    const behind = waitingNow(state.shift);
    liveLayout = shiftView.layoutFor(fit.clientWidth, fit.clientHeight, length, behind, !!Cake);
    // Set here, not in the JSX: the screen measures it now, and flush() is not allowed here.
    canvas.style.width = `${liveLayout.scene * liveLayout.scale}px`;
    screen?.resize(liveLayout);
    setLayout(liveLayout);
  };

  // Every change of the state goes through here.
  const commit = (changes: Partial<typeof initial>) => {
    const before = state.shift;
    const shift = changes.shift ?? before;
    const now = clock.now();
    // First, so that the log has the pick before its sum.
    observe(moments, before, shift, now);
    const next = isNewCustomer(before, shift);
    if (!choosing(shift) && (next || shift.customer.line !== before.customer.line)) {
      record({ event: "sum", ...lineSum(shift) });
    }
    if (shift.index !== before.index) {
      setNewPrice(undefined);
    }
    cues = cuesAfter(cues, before, shift, now, !!Cake);
    cues.push(...(set.order?.cues?.(before, shift, now) ?? []));
    state = {
      ...state,
      ...changes,
      ...(next && { typed: "", told: false }),
      hud: hudOf(shift, moments, now, reducedMotion.matches),
    };
    if (shift.customer.items.length !== before.customer.items.length) {
      relayout();
    }
    deadline.set(shift);
    setView(state);
  };
  const update = (changes: Partial<typeof initial>) => {
    const held = fit.querySelector<HTMLButtonElement>("button:focus");
    commit(changes);
    // Both the DOM and the canvas show it in this frame.
    flush();
    draw();
    if (held && (held.disabled || !held.isConnected)) {
      handOn(held);
    }
  };
  // A button that had the focus is off or gone: the money or the drawer is next, or the first key,
  // or the screen. The trays hand on their own.
  const handOn = (held: HTMLElement) => {
    const key = held.matches(".lm-key") ? fit.querySelector<HTMLElement>(".lm-key") : null;
    const next = ".shift-money, .change-slot:enabled, .report-next button";
    (fit.querySelector<HTMLElement>(next) ?? key ?? root).focus({ preventScroll: true });
  };
  // The profit report, once it is on the screen.
  const reportIn = (shift: Shift) =>
    moments.reportAt === undefined ? undefined : set.report?.of(shift);
  // Read after `view`, which changes as the report comes.
  const report = () => reportIn(view().shift);
  const deadline = createDeadline(clock, () =>
    update({ shift: expire(state.shift, clock.now()).shift }),
  );

  createEffect(
    () => props.options.timer,
    (timer) => {
      if (timer) {
        return;
      }
      if (state.shift.clock.kind !== "off") {
        record({ event: "timerOff" });
      }
      // No flush() in an effect.
      commit({ shift: stopTimer(state.shift, clock.now()) });
      draw();
    },
  );

  // Music only while the shift runs: not in a pause, under "3, 2, 1" nor in the report. A set with a
  // `pace` is told how many wait, for its tempo.
  createEffect(
    () => {
      const { shift } = view();
      // In the report the child thinks.
      if (halt() !== "no" || moments.reportAt !== undefined) {
        return -1;
      }
      // At 0:00 they go home.
      if (moments.closedAt !== undefined) {
        return 0;
      }
      return line?.waiting(shift) ?? queued(shift, undefined, layout().queue.length);
    },
    (count) => {
      playMusic(count < 0 ? null : (set.tracks?.[stage] ?? set.music));
      set.pace?.(count);
    },
  );

  const ending = endingOf({
    save: () => {
      wake.release();
      props.onOver(outcome(state.shift));
    },
    hasReport: () => !!set.report?.of(state.shift),
    report: () => {
      moments.reportAt = clock.now();
      // Also called in an effect, where no flush() is allowed.
      state = { ...state, typed: "" };
      setView(state);
      draw();
      // A button of the shift that had the focus is gone, and the number keys need it inside.
      queueMicrotask(() => {
        if (!root.contains(document.activeElement)) {
          root.focus({ preventScroll: true });
        }
      });
    },
    results: () => props.onEnd(),
  });
  createEffect(
    () => view().hud.resultDue,
    (due) => {
      if (due) {
        ending.end();
      }
    },
  );

  // Once, and not behind a pause card or on a hidden page: Lanjut, or the page shown, comes here again.
  const fallBack = () => {
    const next = givenUp?.next;
    if (next && halted !== "paused" && document.visibilityState !== "hidden") {
      givenUp = undefined;
      next();
    }
  };
  // What a phone without graphics gets: at the start, or when they do not come back.
  const noPicture = () => {
    if (onlySolid(stage)) {
      deadline.stop();
      // Or the next try would draw on the dead graphics.
      freeSolid();
      // Later, as leaving takes this screen away.
      queueMicrotask(props.onNoPicture);
    } else if (shiftView.solid) {
      if (givenUp) {
        return;
      }
      deadline.stop();
      const mine: GivenUp = {};
      givenUp = mine;
      setFetching(true);
      const after = (next: () => void) => () => {
        mine.next = next;
        // Not when the graphics came back meanwhile, or the screen was left.
        if (givenUp === mine) {
          setFetching(false);
          fallBack();
        }
      };
      void dropSolid().then(
        after(props.onNoSolid),
        after(() => setBlind(true)),
      );
    } else {
      setBlind(true);
    }
  };
  // Only time on a visible page counts, as a browser often drops the graphics of a hidden one on
  // purpose. A pause card stays, and Lanjut starts the limit.
  const limitGraphics = () => {
    clearTimeout(graphicsLimit);
    if (graphics?.gone() && halted !== "paused" && document.visibilityState !== "hidden") {
      graphicsLimit = setTimeout(() => {
        // A finished shift needs no picture for its result, but its report cannot go on without one.
        if (!isOver(state.shift) || moments.reportAt !== undefined) {
          noPicture();
        }
      }, GRAPHICS_MS);
    }
  };

  // The CSS transitions that a pause holds still.
  let held: Array<Animation> = [];
  // A shift that is over has only its goodbye left. A pause there would offer to throw away a
  // result that is already decided, so there is none. The report after it has one, to leave by.
  const pause = (to: "paused" | "waiting" = "paused") => {
    const due = expire(state.shift, clock.now()).shift;
    if (due !== state.shift) {
      update({ shift: due });
    }
    if (isOver(state.shift) && moments.reportAt === undefined) {
      return;
    }
    clock.stop();
    wake.release();
    // Brings the screen up to this moment, so no later frame starts a transition. Also takes the
    // timer away.
    update({});
    // Not with `transition: none` in CSS, which would jump to the end.
    for (const animation of fit.getAnimations({ subtree: true })) {
      if ("transitionProperty" in animation && animation.playState === "running") {
        animation.pause();
        // pause() alone takes hold only at the next frame, a step further on.
        const { currentTime } = animation;
        animation.currentTime = currentTime;
        held.push(animation);
      }
    }
    // A shift that stands already keeps the way it stands.
    if (halted === "no" || halted === "counting") {
      stand(to);
    }
    // A card stops the limit.
    limitGraphics();
  };
  const onPauseButton = () => {
    play("tap");
    // A wait for lost graphics has no way out of its own, so the card comes over it.
    if (halted === "waiting" && lost()) {
      stand("paused");
    }
    pause();
  };
  // Without graphics there is no shift to look at.
  const keepAwake = () => {
    if (!blind()) {
      wake.hold();
    }
  };
  const go = () => {
    // One more frame of the standing clock, or the light setting counts the pause as a slow frame.
    draw();
    clock.go();
    deadline.set(state.shift);
    // One that was replaced or cancelled meanwhile is not paused, and must not start again.
    for (const animation of held) {
      if (animation.playState === "paused") {
        animation.play();
      }
    }
    held = [];
    stand("no");
  };
  const count = () => {
    // Lanjut reaches here a moment late, when the page may be gone or the phone turned.
    if (document.visibilityState === "hidden" || blocked() || lost()) {
      stand("waiting");
      // The 2D files may have come while a card or a hidden page held the shift.
      fallBack();
      limitGraphics();
      return;
    }
    // The report has no time to get ready for.
    if (moments.reportAt !== undefined) {
      return go();
    }
    stand("counting");
    keepAwake();
    // The dialog gave the focus back. After a pause by itself nothing had it, so it is still on
    // the dialog's button.
    if (!fit.contains(document.activeElement)) {
      root.querySelector<HTMLElement>(".lm-pause")?.focus();
    }
  };
  const onVisibility = () => {
    limitGraphics();
    if (document.visibilityState !== "hidden") {
      // A shift that never had a picture runs on a hidden page, so count() is not asked for it.
      fallBack();
      if (halted === "waiting") {
        count();
      }
      // A shift that came up on a hidden page was refused its lock, and runs without a pause.
      else if (!ending.ended && !clock.stopped()) {
        keepAwake();
      }
      return;
    }
    pause();
    // A hidden page may be closed for good, so a finished shift gives its result now.
    if (isOver(state.shift)) {
      ending.end();
    }
  };
  const onTurn = () => {
    if (blocked()) {
      pause("waiting");
    } else if (halted === "waiting") {
      count();
    }
  };
  const onGraphics = () => {
    if (graphics?.gone()) {
      pause("waiting");
      // pause() leaves a finished shift alone, and its report may still need the limit.
      limitGraphics();
      return;
    }
    clearTimeout(graphicsLimit);
    givenUp = undefined;
    setFetching(false);
    setBlind(false);
    // count() reads blind(), for the wake lock.
    flush();
    // The frame loop paints nothing while the clock stands.
    draw();
    if (halted === "waiting") {
      count();
    }
  };

  // The one way to the rules. A rejected action changes nothing.
  const act = (seat: Seat, action: Action) => {
    if (clock.stopped()) {
      return;
    }
    const now = clock.now();
    const due = beforeTap(state.shift, now);
    if (due.shift !== state.shift) {
      update({ shift: due.shift });
    }
    if (due.stale || (action.kind === "reveal" && !isStocked(moments, now))) {
      return;
    }
    if (action.kind === "pickQueue" && !line?.ready(state.shift, action.queue, now)) {
      return;
    }
    const before = state.shift.customer;
    const result = apply(state.shift, seat, action, now);
    if (!result.ok) {
      return;
    }
    const { shift } = result.value;
    switch (action.kind) {
      case "enterProfit": {
        const solved = !!shift.report?.solved;
        if (solved) {
          moments.solvedAt = now;
        } else if (shift.report?.misses === 2) {
          cues.push({ id: "nenek", at: now + 400 });
        }
        play(solved ? "right" : "again");
        if (solved) {
          // The bus ticket comes with the right profit.
          play("ticket");
        }
        update({ shift, typed: solved ? state.typed : "" });
        break;
      }
      case "pickQueue":
        update({ shift });
        break;
      case "openShelf":
      case "closeShelf":
        play("shelf");
        update({ shift });
        break;
      case "lookUp": {
        // Only the right one reveals the item, whose price is then said.
        const sought = shift.customer.items[shift.customer.missing?.item ?? 0];
        play(sought?.revealed ? "scan" : "tap");
        if (sought?.revealed) {
          setNewPrice({ said: priceSaid(set, sought) });
        }
        update({ shift });
        break;
      }
      case "reveal": {
        moments.pressed.set(action.item, now + PRESS_MS);
        const item = present(before.items[action.item], "the pressed item");
        // The computer has no price for it, so there is none to say yet.
        if (before.missing?.item === action.item && !item.revealed) {
          play("nofind");
          update({ shift });
          break;
        }
        play(item.revealed ? "tap" : (set.order?.scan ?? "price"));
        setNewPrice({ said: priceSaid(set, item) });
        update({ shift });
        break;
      }
      case "fillBox":
      case "takeBack": {
        const heard = present(set.order?.heard, "the sounds of packing");
        const sound = heard(before, shift.customer, moments, now);
        if (sound === "slide") {
          record({
            event: "pack",
            customer: shift.index + 1,
            try: shift.customer.packing?.misses ?? 0,
          });
        }
        play(sound);
        update({ shift });
        break;
      }
      case "enterTotal": {
        const done = shift.customer.phase === "paying";
        if (done) {
          moments.payingAt = now;
        }
        // Also a line of an order that has more.
        const right = done || shift.customer.line !== before.line;
        record({
          event: "answer",
          ...lineSum(state.shift),
          answer: action.amount,
          try: before.misses + 1,
          right,
        });
        play(right ? "right" : "again");
        update({ shift, typed: done ? state.typed : "" });
        break;
      }
      case "takeMoney":
        play("money");
        // Emptied only here, so the right coins stay while they are taken.
        update({ shift, tray: [] });
        break;
      case "giveChange": {
        const right = shift.customer.phase === "leaving";
        set.change?.log(record, sumOf(state.shift), before, action.pieces, right);
        play(right ? "money" : "again");
        // The right change stays on the tray while it is taken.
        update({ shift, told: false, ...(!right && { tray: [] }) });
        break;
      }
    }
  };

  // The next tap on an item that has no price opens the shelf.
  const reveal = (item: number) => {
    const { missing, items } = state.shift.customer;
    const search = missing?.item === item && missing.noPrice && !items[item]?.revealed;
    act("items", search ? { kind: "openShelf" } : { kind: "reveal", item });
  };
  const take = () => act("money", { kind: "takeMoney" });
  const pickQueue = (queue: 0 | 1) => act("items", { kind: "pickQueue", queue });

  const canCheck = (now: typeof initial) => {
    const sum = reportIn(now.shift);
    if (sum) {
      return !sum.solved && now.typed !== "";
    }
    return now.hud.step === "open"
      ? now.tray.length > 0
      : now.shift.customer.phase === "asking" &&
          !now.shift.customer.missing?.open &&
          now.typed !== "" &&
          isReady(now.shift.customer);
  };

  // A tap on the drawer, which is there only once it is open.
  const pick = (tray: ReadonlyArray<Money>) => {
    if (!clock.stopped()) {
      update({ tray, told: false });
    }
  };

  const press = (key: PadKey) => {
    const sum = reportIn(state.shift);
    // The pad does nothing while nobody is served, or while the shelf is open.
    const idle = choosing(state.shift) || state.shift.customer.missing?.open;
    if (clock.stopped() || (!sum && idle)) {
      return;
    }
    // Nor under "Serbu!", where the rules take nothing either.
    if (state.shift.startingUntil !== undefined) {
      return;
    }
    // Only Hapus works on the trays.
    if (!sum && state.hud.packing) {
      if (key === "del") {
        act("items", { kind: "takeBack" });
      }
      return;
    }
    if (!sum && state.shift.customer.phase === "change") {
      set.change?.press(
        state,
        key,
        (pieces) => act("money", { kind: "giveChange", pieces }),
        update,
      );
      return;
    }
    if (key === "ok") {
      if (canCheck(state)) {
        const kind = sum ? "enterProfit" : "enterTotal";
        act("money", { kind, amount: money(Number(state.typed)) });
      }
      return;
    }
    play(key === "del" ? "tap" : "key");
    if (sum ? sum.solved : state.shift.customer.phase !== "asking") {
      return;
    }
    // A leading 0 is replaced.
    const kept = state.typed === "0" ? "" : state.typed;
    const typed = key === "del" ? state.typed.slice(0, -1) : kept + key;
    if (typed.length <= DIGITS) {
      update({ typed });
    }
  };

  // Digits and Backspace of a real keyboard work the pad from anywhere in the shift.
  const onKeyDown = (event: KeyboardEvent) => {
    // Enter held on "Oke" would also take the money, which has the focus by then.
    if (event.repeat) {
      if (event.key === "Enter") {
        event.preventDefault();
      }
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const key = event.key === "Backspace" ? "del" : DIGIT_KEYS.find((digit) => digit === event.key);
    if (key) {
      press(key);
    }
  };

  // The dev panel plays through the same calls as a finger, so the rules stay in charge.
  const fill: NonNullable<Offers["fill"]> = (answer) => {
    if (line && choosing(state.shift)) {
      pickQueue(line.toPick(state.shift, answer(0) === 0));
      return;
    }
    if (state.shift.customer.phase === "packing") {
      // One tray for each press.
      const action = set.order?.solve?.(state.shift.customer, answer(0) === 0);
      if (action) {
        act("items", action);
      }
      return;
    }
    if (state.shift.customer.phase === "change") {
      let left = answer(changeDue(state.shift.customer));
      const pieces: Array<Money> = [];
      for (const piece of DRAWER.toReversed()) {
        for (; left >= piece; left -= piece) {
          pieces.push(piece);
        }
      }
      // On the tray first, so that it shows what was given.
      update({ tray: pieces });
      act("money", { kind: "giveChange", pieces });
      return;
    }
    state.shift.customer.items.forEach((item, i) => {
      const { missing } = state.shift.customer;
      // A second scan of an item with no price would open the shelf in the middle of this.
      if (!item.revealed && !(missing?.item === i && missing.noPrice)) {
        reveal(i);
      }
    });
    const { missing, items } = state.shift.customer;
    const sought = missing && items[missing.item];
    if (missing && sought && !sought.revealed) {
      reveal(missing.item);
      const right = missing.shelf.findIndex(({ kind }) => kind === sought.kind);
      const wrong = answer(0) !== 0;
      act("items", { kind: "lookUp", item: wrong ? (right + 1) % missing.shelf.length : right });
      if (wrong) {
        return;
      }
    }
    const { customer } = state.shift;
    // A reveal was refused, so digits typed now could belong to nobody.
    if (customer.phase !== "asking" || !isReady(customer)) {
      return;
    }
    for (const _ of state.typed) {
      press("del");
    }
    for (const digit of String(answer(currentLine(state.shift.customer).answer))) {
      press(present(DIGIT_KEYS[Number(digit)], "a digit key"));
    }
  };
  // Only where change is given, and only while it is due.
  const change: NonNullable<Offers["change"]> = (answer) => {
    if (state.shift.customer.phase === "change") {
      fill(answer);
    }
  };
  if (import.meta.env.DEV) {
    onSettled(() => offer({ fill, ...(set.change && { change }) }));
  }

  onSettled(() => {
    // A screen reader hears where it is, and Tab goes on to the buttons.
    root.focus({ preventScroll: true });
    root.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibility);
    const unwatchTurn = watchTurn(onTurn);
    const unwatch = () => {
      document.removeEventListener("visibilitychange", onVisibility);
      unwatchTurn();
      // A screen that was left waits for nothing.
      givenUp = undefined;
    };
    // The phone may have turned while the shift was downloading. Later, because pause() flushes.
    if (blocked()) {
      queueMicrotask(onTurn);
    }
    deadline.set(state.shift);
    screen = shiftView.open(canvas, set, stage, liveLayout);
    const open = screen;
    if (!open) {
      // A shift always has a picture: without 3D it starts again in 2D, or it is left.
      noPicture();
      return () => {
        unwatch();
        wake.release();
        deadline.stop();
      };
    }
    wake.hold();
    // After open(), so that the renderer has built itself again before the shift hears of it.
    const watched = watchGraphics(
      canvas,
      canvas.getContext("webgl2")?.isContextLost() === true,
      onGraphics,
    );
    graphics = watched;
    if (watched.gone()) {
      // Later, as for a turned phone.
      queueMicrotask(onGraphics);
    }
    const paint = (time: number) => open.draw(state.shift, moments, time, reducedMotion.matches);
    draw = () => paint(clock.now());

    const resize = () => {
      relayout();
      // Resizing cleared the canvas.
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(fit);
    resize();

    const onPointerDown = (event: PointerEvent) => {
      // Any finger, so a thumb resting on the screen blocks nothing.
      if (event.button !== 0) {
        return;
      }
      // Read at the tap: the window may have turned with no change of size.
      const toGame = createToGame(
        { width: canvas.clientWidth, height: canvas.clientHeight },
        turned(),
        { width: liveLayout.scene, height: liveLayout.view.height },
      );
      // In the window's directions, also when the canvas is turned.
      const corner = canvas.getBoundingClientRect();
      const { x, y } = toGame(event.clientX - corner.left, event.clientY - corner.top);
      const smallest = SMALLEST / liveLayout.scale;
      const { phase } = state.shift.customer;
      if (phase === "asking") {
        const item = hit(targetsOf(liveLayout, set).items, x, y, smallest);
        if (item >= 0) {
          reveal(item);
        }
      } else if (
        phase === "paying" &&
        hit([targetsOf(liveLayout, set).money], x, y, smallest) === 0
      ) {
        take();
      }
    };
    root.addEventListener("pointerdown", onPointerDown);

    // Only draws. The rules advance with the timer and the player.
    let request = requestAnimationFrame(function frame(frameTime) {
      request = requestAnimationFrame(frame);
      const time = clock.at(frameTime);
      const hud = hudOf(state.shift, moments, time, reducedMotion.matches);
      if (JSON.stringify(hud) !== JSON.stringify(state.hud)) {
        state = { ...state, hud };
        setView(state);
      }
      // A standing picture is drawn by whatever changes it, and a paused shift starts nothing.
      if (clock.stopped()) {
        return;
      }
      // A shift that is over is never paused, so its clock runs behind the turn-phone screen too.
      if (!blocked()) {
        paint(time);
      }
      const sounds = dueCues(cues, time);
      cues = sounds.pending;
      for (const { id, variant } of sounds.due) {
        play(id, variant);
      }
    });

    return () => {
      unwatch();
      wake.release();
      deadline.stop();
      clearTimeout(graphicsLimit);
      watched.dispose();
      cancelAnimationFrame(request);
      root.removeEventListener("pointerdown", onPointerDown);
      observer.disconnect();
      open.dispose();
    };
  });

  const customer = () => view().shift.customer;
  const asking = () => customer().phase === "asking";
  const items = () => (asking() && view().hud.stocked ? customer().items : []);
  // The hand that takes the change is the leaver's, also once the next one is here.
  const changing = () => {
    const now = view();
    const { departure } = moments;
    return now.hud.step === "give" && departure ? { ...now, shift: departure } : now;
  };
  // The right total is in: they pay, or they paid.
  const settled = () =>
    !isWaiting(customer()) && customer().phase !== "gaveUp" && !choosing(view().shift);
  const sign = () =>
    (report() && set.report?.sign(stage)) || (set.change?.sign(stage) ?? m.stage_warung({ stage }));
  const say = () => {
    const { phase, misses } = customer();
    const own = set.change?.said(view()) ?? set.order?.said(view().shift);
    if (own) {
      return own;
    }
    if (phase === "asking") {
      if (misses > 0) {
        return m.customer_again();
      }
      // The boss buys for the whole family, and says so.
      return stage === "1-4" ? m.customer_hello_bulk() : m.customer_hello();
    }
    if (phase === "gaveUp") {
      return m.customer_sorry();
    }
    return phase === "paying" ? m.customer_pay() : m.customer_thanks();
  };
  // Where the bubbles are. While change is given, a view that draws it itself looks from another
  // place.
  const places = () => {
    const now = layout();
    return (view().hud.step && now.change) || now;
  };
  const bubbleAt = () => {
    const { wide } = layout();
    const { bubble } = places();
    const goodbye = hasLeft(customer()) ? bubble.goodbye : undefined;
    const { x, y } = goodbye ?? bubble;
    // The cap of the child reaches further right.
    const cap = wide ? 8 : 5;
    const left = `${x + (customer().regular === "kid" ? cap : 0)}px`;
    return goodbye || bubble.bottom === undefined
      ? { left, top: `${y}px` }
      : { left, bottom: `${bubble.bottom}px` };
  };
  // The bubble of an order keeps its name sign with it, so it takes the other places of a bubble
  // here: where one who leaves stands, and over the heads.
  const orderLayout = () => {
    const now = layout();
    const { bubble } = places();
    const goodbye = hasLeft(customer()) ? bubble.goodbye : undefined;
    return { ...now, bubble: { ...bubble, ...goodbye } };
  };
  const orderOver = () => {
    const { bottom } = places().bubble;
    return bottom === undefined || hasLeft(customer()) ? undefined : `${bottom}px`;
  };
  // The help that Nenek speaks. A puzzled customer speaks for themself.
  const nenekSays = () => {
    const help =
      set.change?.help(customer()) ??
      set.order?.help(customer(), layout().wide) ??
      helpFor(customer());
    // A digit typed while the drawer is open gets the customer's answer first.
    return view().told || help.kind === "none" || help.kind === "puzzled" ? null : help;
  };
  // Quieter while her help is on the screen. The cleanup also runs when the shift is left.
  createEffect(
    () => {
      const sum = report();
      return sum ? !!set.report?.helping(sum) : view().hud.talking && nenekSays() !== null;
    },
    (helping) => {
      duckMusic(helping);
      return () => duckMusic(false);
    },
  );
  const guide = () => {
    // The later worlds have change too, which their children know from the market.
    const own = set.order ?? set.change;
    return own ? own.guide(view(), layout()) : guideFor(view().shift, view().typed, layout().wide);
  };
  // Not on top of help: the customer and then Nenek have something else to say. Nor on the
  // customer's answer to a typed digit.
  const guideLine = () => {
    const { changeMisses } = customer();
    const quiet = helpFor(customer()).kind !== "none" || changeMisses > 0 || view().told;
    return quiet ? undefined : guide()?.line;
  };
  // The hand on the money is for every customer. In 2D the canvas draws it.
  const tip = () => {
    if (report()) {
      return undefined;
    }
    const onMoney = layout().tips.money;
    if (onMoney && customer().phase === "paying") {
      return onMoney;
    }
    const step = guide();
    if (!view().hud.stocked || !step) {
      return undefined;
    }
    if ("at" in step) {
      return step.at;
    }
    const { target } = step;
    if (target === "money") {
      return undefined;
    }
    const { tips } = layout();
    return isItem(target) ? tips.items[target] : tips[target];
  };
  const guideBox = () => {
    const { right, bottom, paying = right } = places().guide;
    const inset = customer().phase === "paying" ? paying : right;
    return { right: `${inset}px`, bottom: `${bottom}px`, "z-index": "var(--layer-ui)" };
  };
  const countRoom = () => {
    if (layout().change) {
      return "low";
    }
    return layout().wide ? "full" : "small";
  };
  const hintBox = () => {
    const { right, top, bottom } = places().hint;
    return {
      right: `${right}px`,
      top: top === undefined ? undefined : `${top}px`,
      bottom: bottom === undefined ? undefined : `${bottom}px`,
      "z-index": "var(--layer-ui)",
    };
  };
  const receiptState = (): ReceiptState => {
    if (settled()) {
      return "right";
    }
    if (asking() && customer().misses > 0 && !view().typed) {
      return "wrong";
    }
    return "typing";
  };

  const typed = () => (settled() ? String(currentLine(customer()).answer) : view().typed);

  const reportReceipt = () => {
    const sum = report();
    return sum && set.report?.receipt(sum, view().typed);
  };

  const leaving = () => {
    const { patience } = view().hud;
    return !!patience && patienceLevel(patience) === "low";
  };

  return (
    <section
      class={["shift", { "shift-still": halt() !== "no", "shift-solid": solid }]}
      tabindex="-1"
      aria-label={sign()}
      ref={(element) => (root = element)}
    >
      <div class="shift-fit" ref={(element) => (fit = element)}>
        {canvas}
        <div
          class="lm lm-screen"
          style={{
            width: `${layout().view.width}px`,
            height: `${layout().view.height}px`,
            transform: `scale(${layout().scale})`,
          }}
        >
          <div class="lm-scene">
            {Cake && (
              <Cake
                served={view().shift.served}
                layout={layout()}
                hidden={isHelping(customer())}
                Tiers={solid ? undefined : wedding?.Tiers}
              />
            )}
            <div class="lm-top">
              <PauseButton onClick={onPauseButton} />
              <StageSign>{sign()}</StageSign>
              <div style={{ flex: "1" }} />
              <Show when={!report()}>
                <StatusPill
                  icon="bag"
                  label={m.served_label({
                    served: view().shift.served,
                    target: STAGES[stage].target,
                  })}
                >
                  {view().shift.served}/{STAGES[stage].target}
                </StatusPill>
                <Show when={view().hud.clock}>
                  {(time) => (
                    <StatusPill icon="clock" label={m.time_label({ clock: time() })}>
                      {time()}
                    </StatusPill>
                  )}
                </Show>
              </Show>
            </div>
            <Show when={report()}>
              {(sum) => (
                <Show when={set.report}>
                  {(of) => {
                    const View = of().View;
                    return (
                      <View
                        stage={stage}
                        report={sum()}
                        wide={layout().wide}
                        onNext={props.onEnd}
                      />
                    );
                  }}
                </Show>
              )}
            </Show>
            {/* Always there, so a screen reader hears each new thing said, once. */}
            <div aria-live="polite" aria-atomic="true">
              <Show when={report()}>
                {(sum) => (
                  <Show when={set.report}>
                    {(of) => {
                      const Bubble = of().Bubble;
                      return <Bubble stage={stage} report={sum()} layout={layout()} />;
                    }}
                  </Show>
                )}
              </Show>
              {/* On a small phone "Maaf" of the other queue takes the bubble's place. */}
              <Show
                when={
                  !report() && view().hud.talking && !(view().hud.queues?.sorry && !layout().wide)
                }
              >
                <Show
                  when={nenekSays()}
                  fallback={
                    <Show
                      when={guideLine()}
                      fallback={
                        OrderBubble ? (
                          <div
                            class={{ "shift-over shift-over-order": orderOver() !== undefined }}
                            style={{ bottom: orderOver() }}
                          >
                            <OrderBubble shift={view().shift} layout={orderLayout()}>
                              {say()}
                            </OrderBubble>
                          </div>
                        ) : (
                          <div
                            class={["lm-abs", { "shift-over": "bottom" in bubbleAt() }]}
                            style={{ ...bubbleAt(), "z-index": "var(--layer-ui)" }}
                          >
                            <SpeechBubble maxWidth={places().bubble.maxWidth}>{say()}</SpeechBubble>
                          </div>
                        )
                      }
                    >
                      {(line) => (
                        <div class="lm-abs shift-hint shift-guide" style={guideBox()}>
                          <SpeechBubble speaker="nenek" maxWidth={places().guide.maxWidth}>
                            {line()}
                          </SpeechBubble>
                        </div>
                      )}
                    </Show>
                  }
                >
                  {(help) => {
                    const hint = () => {
                      const said = help();
                      return said.kind === "hint" ? said.text : "";
                    };
                    const blocks = () => {
                      const said = help();
                      return said.kind === "blocks" ? said : null;
                    };
                    return (
                      <div class="lm-abs shift-hint" style={hintBox()}>
                        <SpeechBubble speaker="nenek" maxWidth={places().hint.maxWidth}>
                          {ChangeBlocks && <ChangeBlocks help={help()} room={countRoom()} />}
                          {/* Over a work table five large rows would reach behind the top bar. */}
                          {OrderBlocks && (
                            <OrderBlocks help={help()} compact={solid || !layout().wide} />
                          )}
                          <Show when={blocks()} fallback={hint()}>
                            {(shown) => (
                              <AnswerBlocks
                                prices={shown().prices}
                                compact={!layout().wide && Math.max(...shown().prices) > 6}
                              >
                                {answerLine(shown().answer, shown().prices.length, layout().wide)}
                              </AnswerBlocks>
                            )}
                          </Show>
                        </SpeechBubble>
                      </div>
                    );
                  }}
                </Show>
              </Show>
            </div>
            <Show when={!report()}>
              {OrderView ? (
                <OrderView
                  art={orderArt()}
                  now={view()}
                  wide={layout().wide}
                  layout={layout()}
                  onTap={reveal}
                  onShelf={(action) => act("items", action)}
                  onTray={(tray) => act("items", { kind: "fillBox", tray })}
                />
              ) : (
                <For each={items()} keyed={false}>
                  {(item, i) => {
                    const name = () => nameOf(item().kind);
                    return (
                      <button
                        type="button"
                        class="lm lm-item"
                        style={box(present(layout().items[i], "an item's place"))}
                        aria-label={
                          item().revealed
                            ? m.item_price({ item: name(), price: item().price })
                            : m.item_check({ item: name() })
                        }
                        onClick={onClick(() => reveal(i))}
                      >
                        <PriceTag
                          price={item().revealed ? item().price : null}
                          small={layout().small}
                          pop
                        />
                      </button>
                    );
                  }}
                </For>
              )}
              <Show when={customer().phase === "paying"}>
                <button
                  type="button"
                  class="shift-money"
                  style={box(layout().money)}
                  aria-label={set.change?.takeLabel(customer()) ?? m.take_money()}
                  onClick={onClick(take)}
                />
              </Show>
              {/* Fixed for the whole screen, so it needs no Show. */}
              {ChangeView && set.change && (
                <ChangeView now={changing()} layout={layout()} art={set.change.art} onPick={pick} />
              )}
              {QueueView && (
                <QueueView now={view()} layout={layout()} art={orderArt()} onPick={pickQueue} />
              )}
              <Show when={view().hud.patience !== null}>
                <div
                  class="lm-abs"
                  style={{
                    left: `${layout().meter.x}px`,
                    top: `${layout().meter.y}px`,
                    "z-index": "var(--layer-ui)",
                  }}
                >
                  <PatienceBar value={view().hud.patience ?? 0} small={!layout().wide} />
                </div>
              </Show>
              <Show when={view().hud.paid}>
                {(paid) => (
                  <div
                    class="lm-abs"
                    style={{
                      left: `${layout().amount.x}px`,
                      top: `${layout().amount.y}px`,
                      "z-index": "var(--layer-ui)",
                    }}
                  >
                    <PaidAmount amount={paid()} />
                  </div>
                )}
              </Show>
            </Show>
          </div>
          <div class="lm lm-panel">
            <Receipt
              prices={customer().items.map((item) => (item.revealed ? item.price : null))}
              typed={typed()}
              state={receiptState()}
              change={
                reportReceipt() ||
                line?.receipt(view().shift) ||
                set.change?.receipt(view()) ||
                set.order?.receipt(customer(), typed(), receiptState(), view().hud)
              }
            />
            <NumberPad
              canCheck={canCheck(view())}
              onKey={press}
              labels={
                set.change?.padLabels(view().hud.step) ?? set.order?.padLabels(view().hud.packing)
              }
            />
          </div>
          <Show when={tip()}>
            {(at) => (
              <span class="shift-hand" style={{ left: `${at().x}px`, top: `${at().y}px` }}>
                <Art drawings={[tapHand]} class="lm-point" />
              </span>
            )}
          </Show>
          {/* Always there, so a screen reader hears it. */}
          <div role="status">
            <Show when={fetching()}>
              <div
                class="lm-abs shift-ready"
                style={{
                  left: `${layout().scene / 2}px`,
                  top: `${layout().view.height / 2}px`,
                  translate: "-50% -50%",
                  "white-space": "nowrap",
                  // At 20px it is wider than the shop on a small phone.
                  "font-size": "17px",
                  "z-index": "var(--layer-ui)",
                }}
              >
                {m.graphics_wait()}
              </div>
            </Show>
          </div>
          <Show when={halt() === "counting"}>
            <Countdown onDone={go} />
          </Show>
        </div>
      </div>
      {/* Always there, so a screen reader hears it: once for each countdown, without numbers. */}
      <p class="lm-heard" aria-live="polite">
        {halt() === "counting" ? m.countdown_ready() : ""}
      </p>
      <p class="lm-heard" aria-live="polite">
        <Show when={newPrice()} keyed>
          {(price: { said: string }) => <span>{price.said}</span>}
        </Show>
      </p>
      {/* Once each: the customer is about to go, and the shift's time is over. */}
      <p class="lm-heard" aria-live="polite">
        {leaving() ? m.patience_going() : ""}
      </p>
      <p class="lm-heard" aria-live="polite">
        {view().hud.clock === "0:00" ? m.time_up() : ""}
      </p>
      <Show when={halt() === "paused"}>
        <PauseDialog
          scale={layout().scale}
          onContinue={count}
          onRestart={() => props.onRestart()}
          onMap={() => props.onMap()}
        />
      </Show>
      <Show when={blind()}>
        <p class="lm shift-problem" role="alert">
          {m.no_graphics()}
        </p>
      </Show>
    </section>
  );
}
