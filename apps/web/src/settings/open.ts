// Whether the settings are open. Here, so that App can open them again after a page for parents.
import { createSignal } from "solid-js";

const [shown, setShown] = createSignal(false);

export const settingsShown = shown;
export const showSettings = (next: boolean) => void setShown(next);
