// The app's one account. Loaded with import(), as it brings Effect and the contract with it.
import { GOOGLE_START_PATH } from "@laris/protocol/api";
import { save } from "../save/app";
import { createAccount } from "./account";
import { createApi } from "./client";
import { mark } from "./mark";

export const account = createAccount(createApi(location.origin), {
  mark,
  profileId: () => save.state().data.profileId,
  online: () => navigator.onLine,
  leave: () => location.assign(GOOGLE_START_PATH),
});
