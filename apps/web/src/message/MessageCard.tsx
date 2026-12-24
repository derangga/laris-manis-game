// Nenek's card, as MessageCard of the mockup.
import { nenek } from "@laris/art/nenek";
import { createUniqueId } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { tapGuard } from "../ui/guard";
import { createScreenScale } from "../ui/screen-scale";
import type { Message } from "./due";
import "./message.css";

const TEXT = {
  damaged: m.message_damaged,
  cannotSave: m.message_cannot_save,
  rest: m.message_rest,
};

export function MessageCard(props: { message: Message; onClose: () => void }) {
  const press = tapGuard();
  const textId = createUniqueId();
  const scale = createScreenScale();

  return (
    <Dialog class="message" labelledBy={textId} scale={scale()} onClose={() => props.onClose()}>
      {(close) => (
        <>
          <Art drawings={[nenek]} class="message-nenek" />
          <div class="message-body">
            <p id={textId}>{TEXT[props.message]()}</p>
            <Button onClick={press(close)}>{m.key_ok()}</Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
