// The way to the account, in the first download. The rest comes with a tap or a return from Google.
// Types only from the contract, so that a guest downloads none of it.
import type { SignInResult } from "@laris/protocol/api";
import { createSignal } from "solid-js";
import type { Reload } from "../message/MessageCard";
import { mark } from "./mark";
import type { Notice } from "./NoticeCard";

const [asked, setAsked] = createSignal<object>();

// A new object for each tap. App opens the card.
export const accountAsked = asked;
export const openAccount = () => void setAsked({});

// A question about whose stars these are, which nobody has seen. App opens the card for it, only
// while it waits. Once a card has shown it, none comes by itself again in this visit.
const [waiting, setWaiting] = createSignal(false);
let seen = false;
export const questionWaits = waiting;
// `asked`: there is a question now.
export const askWhose = (asked: boolean) => void setWaiting(asked && !seen);
export const sawQuestion = () => {
  seen = true;
  setWaiting(false);
};

export type Told = {
  readonly message: Notice;
  // "Coba lagi".
  readonly retry?: ((reload: Reload) => void) | undefined;
  // "Main sendiri", where a card is to be left too.
  readonly leave?: (() => void) | undefined;
};

const [told, setTold] = createSignal<Told>();

// Nenek's card for the account. App shows it, so that it also comes once the account card is closed.
export const accountTold = told;
export const tellAccount = (next: Told) => void setTold(next);

// For a change of the save, the start of the game and the return of the internet: sends to the account
// what it does not have. A guest has no profile and no mark, and downloads nothing.
export function accountChanged(profileId: string | null) {
  if (profileId === null && !mark.has()) {
    return;
  }
  void import("./app").then(
    ({ account }) => account.sync(),
    () => {},
  );
}

// A result that the contract adds stops the build here.
const RESULTS: Record<SignInResult, true> = {
  ok: true,
  batal: true,
  "coba-lagi": true,
  "akun-lain": true,
};

const isResult = (value: string | null): value is SignInResult =>
  value !== null && Object.hasOwn(RESULTS, value);

type Page = {
  readonly location: Pick<Location, "href">;
  readonly history: Pick<History, "state" | "replaceState">;
};

// Google sign-in ends at `/?masuk=<result>`. Taken out of the address, so that a reload does not say
// it again. An unknown value is left alone.
export function takeResult(page: Page) {
  const url = new URL(page.location.href);
  const value = url.searchParams.get("masuk");
  if (!isResult(value)) {
    return undefined;
  }
  url.searchParams.delete("masuk");
  page.history.replaceState(page.history.state, "", url.href);
  return value;
}
