import { accountChanged } from "../account/open";
import { createSave, keepData } from "./save";

// The app's one save. Import it from here, so tests of `createSave` never touch the browser.
export const save = createSave(
  () => localStorage,
  {},
  ({ profileId }) => accountChanged(profileId),
);

keepData(navigator.storage);
