export type Message = "damaged" | "cannotSave" | "rest";

// The message to show on this screen now. Never during a shift, a result, the badge, the opening or
// the choosing screen.
export function nextMessage(now: {
  screen: string;
  damaged: boolean;
  cannotSave: boolean;
  restDue: boolean;
  // The save messages already closed in this visit.
  told: ReadonlySet<Message>;
}): Message | undefined {
  if (now.screen !== "title" && now.screen !== "map") {
    return;
  }
  if (now.damaged && !now.told.has("damaged")) {
    return "damaged";
  }
  if (now.screen !== "map") {
    return;
  }
  if (now.cannotSave && !now.told.has("cannotSave")) {
    return "cannotSave";
  }
  if (now.restDue) {
    return "rest";
  }
}
