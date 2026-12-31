// Back, on Android or by a swipe from the edge, must not throw a shift away: while one is on the
// screen it holds one history entry, and going back from it asks the shift instead.
type Page = {
  readonly history: Pick<History, "state" | "pushState" | "back" | "forward">;
  addEventListener: (type: "popstate", listener: () => void) => void;
};

export function createBack(page: Page) {
  // What Back does in the shift on the screen.
  let ask: (() => void) | undefined;
  // A back() from here has not landed yet. It lands later, so held() is still true until then.
  let leaving = false;
  const held = () => page.history.state === "shift";
  // Takes the entry away, once no shift needs it.
  const letGo = () => {
    if (!ask && held() && !leaving) {
      leaving = true;
      page.history.back();
    }
  };
  const onPop = () => {
    // Came forward again.
    if (held()) {
      letGo();
      return;
    }
    // Our own back(), which after Ulangi lands in the new shift.
    const own = leaving;
    leaving = false;
    if (ask) {
      // Not a second pushState: browsers skip an entry that a page adds without a tap.
      page.history.forward();
      if (!own) {
        ask();
      }
    }
  };
  // The same function again is no second listener.
  const listen = () => page.addEventListener("popstate", onPop);

  // Gives back how to let go of the entry, for when the shift leaves the screen.
  const holdBack = (onBack: () => void) => {
    ask = onBack;
    listen();
    if (!held()) {
      page.history.pushState("shift", "");
    }
    return () => {
      // A newer shift keeps the entry.
      if (ask === onBack) {
        ask = undefined;
        letGo();
      }
    };
  };
  // A reload during a shift left its entry behind.
  const dropOldEntry = () => {
    listen();
    letGo();
  };

  return { holdBack, dropOldEntry };
}

export const { holdBack, dropOldEntry } = createBack(globalThis);
