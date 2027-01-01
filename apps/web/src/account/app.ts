// The app's one account. Loaded with import(), as it brings Effect and the contract with it.
import { GOOGLE_START_PATH } from "@laris/protocol/api";
import { save } from "../save/app";
import { createAccount } from "./account";
import { createApi } from "./client";
import { intent } from "./intent";
import { mark } from "./mark";
import { askWhose } from "./open";

export const account = createAccount(createApi(location.origin), {
  mark,
  save,
  intent,
  online: () => navigator.onLine,
  leave: () => location.assign(GOOGLE_START_PATH),
  askWhose,
});
