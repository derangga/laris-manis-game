// Whether the settings are open. Here, so that App can open them again after a page for parents.
import { createSignal } from "solid-js";

const [shown, setShown] = createSignal(false);
// "Untuk orang tua" takes their place, so that no card lies over another. Its arrow brings them back.
const [aside, setAside] = createSignal(false);
let returned = false;

export const settingsShown = shown;
export const settingsAside = aside;
// Whether they just came back from that card, which decides where the focus goes.
export const settingsReturned = () => returned;
export const showSettings = (next: boolean) => {
  returned = false;
  setShown(next);
};
export const putSettingsAside = (next: boolean) => {
  returned = !next;
  setAside(next);
};
