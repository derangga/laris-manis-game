import { createSave, keepData } from "./save";

// The app's one save. Import it from here, so tests of `createSave` never touch the browser.
export const save = createSave(() => localStorage);

keepData(navigator.storage);
