// One phone with the real account.ts, save.ts and mark.ts in two tabs, and a Worker that does one D1
// statement at a time. Its steps are the actions of Account.tla, under the same names, so that a path
// of the model runs here, and a run from here can be checked against the model.
import type { Progress } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { ProfileId } from "@laris/protocol/ids";
import * as Schema from "effect/Schema";
import { flush } from "solid-js";
import { createAccount } from "../src/account/account";
import type { AccountApi, Trouble } from "../src/account/client";
import type { Intent } from "../src/account/intent";
import { ACCOUNT_KEY, createMark } from "../src/account/mark";
import { fresh, parse } from "../src/save/check";
import { createSave, KEY } from "../src/save/save";

type Profile = "a1" | "a2" | "b1";
type TabName = "t1" | "t2";
export type Step = readonly [action: string, ...params: ReadonlyArray<string>];

const PROFILES = ["a1", "a2", "b1"] as const;
const ID = Object.fromEntries(
  PROFILES.map((name) => [
    name,
    Schema.decodeSync(ProfileId)(`7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b${name}`),
  ]),
) as Record<Profile, ProfileId>;
const nameOf = (id: string) => PROFILES.find((name) => ID[name] === id)!;
// Star s1 is two stars on stage 1-1, and so on: a stage of its own for each star of the model.
const stageOf = (star: string) => {
  const nth = Number(star.slice(1)) - 1;
  return `${Math.floor(nth / 4) + 1}-${(nth % 4) + 1}` as StageId;
};
const starOf = (stage: string) => `s${(Number(stage[0]) - 1) * 4 + Number(stage[2])}`;
const resultsOf = (stars: ReadonlySet<string>) =>
  [...stars].map((star) => ({ stageId: stageOf(star), stars: 2, gold: false }) as const);
const starsOf = (progress: Progress) => Object.keys(progress).map(starOf).toSorted();
const settle = () =>
  new Promise((resolve) => {
    setImmediate(resolve);
  });

type Answer = Awaited<ReturnType<AccountApi[keyof AccountApi]>>;

// A request on its way. `at`: what the Worker has done of it.
type Request = {
  readonly tab: object;
  readonly kind: "me" | "gone" | "put" | "remove" | "signOut";
  readonly token: number;
  readonly profile?: Profile;
  readonly stars: ReadonlyArray<string>;
  at: "sent" | "read" | "wrote" | "done";
  // Who is signed in, as the Worker read it before it writes a PUT.
  reader?: Profile;
  answer?: Answer;
  failed?: boolean;
  readonly hear: (answer: Answer) => void;
  readonly trouble: (trouble: Trouble) => Answer;
};

const often = (times: number, step: Step): Array<Step> => Array.from({ length: times }, () => step);

export function createPhone() {
  const items = new Map<string, string>();
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
  const save = () => (items.has(KEY) ? parse(items.get(KEY)!, {}) : fresh());
  let cookie = 0;
  const sessions: Array<Profile | undefined> = [undefined];
  const accounts = {
    a1: { there: "live", stars: new Set<string>() },
    a2: { there: "none", stars: new Set<string>() },
    b1: { there: "live", stars: new Set<string>() },
  };
  const requests: Array<Request> = [];
  // Requests that the phone gave up on, which the Worker may still handle.
  const late: Array<Request> = [];
  const log: Array<{ readonly action?: string; readonly state: object }> = [];

  const wipe = (profile: Profile) => {
    accounts[profile] = { there: "deleted", stars: new Set() };
    sessions.forEach((of, token) => of === profile && (sessions[token] = undefined));
  };

  const load = (away: boolean) => {
    const tab = { away, leaving: false, asked: false };
    const ask = <T extends Answer>(
      kind: Request["kind"],
      trouble: (trouble: Trouble) => T,
      profile?: Profile,
      stars: ReadonlyArray<string> = [],
    ) =>
      new Promise<T>((resolve) => {
        requests.push({
          tab,
          kind,
          token: cookie,
          ...(profile && { profile }),
          stars,
          at: "sent",
          hear: (answer) => resolve(answer as T),
          trouble,
        });
      });
    const api: AccountApi = {
      me: () => ask("me", (show) => ({ show })),
      save: (id, { results }) =>
        ask(
          "put",
          (show) => ({ show }),
          nameOf(id),
          results.map(({ stageId }) => starOf(stageId)),
        ),
      gone: (id) => ask("gone", () => undefined, nameOf(id)),
      remove: (id) => ask("remove", (trouble) => trouble, nameOf(id)),
      signOut: () => ask("signOut", (trouble): Trouble | undefined => trouble),
      agree: () => Promise.reject(new Error("The parent has agreed")),
      decline: () => Promise.reject(new Error("The parent has agreed")),
    };
    const mark = createMark(() => storage);
    let intent: Intent | undefined;
    const store = createSave(
      () => storage,
      {},
      // As accountChanged() in open.ts.
      ({ profileId }) => {
        if (profileId !== null || mark.has()) {
          void account.sync();
        }
      },
    );
    const account = createAccount(api, {
      mark,
      save: store,
      intent: {
        set: (profileId) => void (intent = { profileId, at: Date.now() }),
        remove: () => void (intent = undefined),
      },
      online: () => true,
      leave: () => void (tab.away = true),
      askWhose: () => {},
    });
    return Object.assign(tab, { account, store, mark, intent: () => intent });
  };
  const tabs = { t1: load(false), t2: load(false) };

  // The requests of a tab that wait for an answer, oldest first.
  const waiting = (name: TabName) => requests.filter(({ tab }) => tab === tabs[name]);

  // A page that is gone hears nothing, and the Worker may still handle what it sent.
  const giveUp = (request: Request) => {
    const { kind, token, profile, stars, at } = request;
    // The same one twice does no more than once.
    const same = (it: Request) =>
      it.kind === kind &&
      it.token === token &&
      it.profile === profile &&
      it.stars.join() === stars.join();
    if (["put", "remove", "signOut"].includes(kind) && /sent|read/.test(at) && !late.some(same)) {
      late.push({ ...request, at: "sent" });
    }
  };
  const unload = (name: TabName) => {
    for (const request of waiting(name)) {
      giveUp(request);
      requests.splice(requests.indexOf(request), 1);
    }
  };
  const theirs = (profile: Profile, of: Profile | undefined) =>
    accounts[profile].there === "live" && of === profile;

  // What the Worker does next with a request, and the model's name for it.
  const work = (request: Request, tooOld = false) => {
    const of = sessions[request.token];
    const { kind, profile } = request;
    const done = (action: string, answer: Answer) => {
      request.at = "done";
      request.answer = answer;
      return action;
    };
    if (kind === "me") {
      return done(
        "ServeMe",
        of
          ? {
              show: "signedIn",
              account: {
                email: of,
                consentNeeded: false,
                profile: { id: ID[of], player: null, results: resultsOf(accounts[of].stars) },
              },
            }
          : { show: "signedOut" },
      );
    }
    if (kind === "signOut") {
      sessions[request.token] = undefined;
      return done("ServeSignOut", undefined);
    }
    if (kind === "gone") {
      return done("ServeGone", accounts[profile!].there === "deleted");
    }
    if (kind === "remove") {
      if (!of) {
        return done("ServeRemove", "signedOut");
      }
      if (of !== profile) {
        return done("ServeRemove", "notYours");
      }
      if (tooOld) {
        return done("ServeRemove", "tooOld");
      }
      wipe(of);
      return done("ServeRemove", "deleted");
    }
    if (request.at === "sent") {
      if (!of) {
        return done("PutReads", { show: "signedOut" });
      }
      request.at = "read";
      request.reader = of;
      return "PutReads";
    }
    const { reader } = request;
    if (request.at === "read") {
      if (theirs(profile!, reader)) {
        request.stars.forEach((star) => accounts[profile!].stars.add(star));
      }
      request.at = "wrote";
      return "PutWrites";
    }
    return done(
      "PutAnswers",
      theirs(profile!, reader)
        ? { show: "saved", cloud: { player: null, results: resultsOf(accounts[profile!].stars) } }
        : { show: "notYours" },
    );
  };

  const state = () => {
    const { profileId, progress } = save();
    const seen = (name: TabName) => {
      const { account, away } = tabs[name];
      // "...": the model has more of a tab than this.
      const shown: Record<string, string | boolean | number> = { away, "...": 0 };
      if (!away) {
        const view = account.view();
        shown.known =
          view?.show === "signedIn"
            ? nameOf(view.profileId!)
            : { signedOut: "out", ended: "ended", none: "-" }[view?.show ?? "none"];
        shown.sure = account.confirming();
      }
      const kinds = new Set(waiting(name).map(({ kind }) => kind));
      if (kinds.has("put")) {
        shown.pc = "put";
      }
      if (kinds.has("signOut")) {
        shown.pc = "leave";
      }
      if (kinds.has("remove")) {
        shown.an = "remove";
      }
      return shown;
    };
    flush();
    return {
      dev: { prof: profileId === null ? "guest" : nameOf(profileId), stars: starsOf(progress) },
      mark: items.has(ACCOUNT_KEY),
      cookie,
      acct: Object.fromEntries(
        PROFILES.map((name) => [
          name,
          { st: accounts[name].there, stars: [...accounts[name].stars].toSorted() },
        ]),
      ),
      tab: { t1: seen("t1"), t2: seen("t2") },
    };
  };
  log.push({ state: state() });

  const back = (name: TabName, parent: string) => {
    const now = sessions[cookie];
    const other = now !== undefined && now[0]!.toUpperCase() !== parent;
    const ofA = accounts.a1.there === "deleted" ? "a2" : "a1";
    const profile = parent === "B" ? "b1" : ofA;
    const asked = tabs[name].intent();
    if (!other) {
      sessions[cookie] = undefined;
      cookie = sessions.push(profile) - 1;
      accounts[profile].there = "live";
    } else {
      // The model counts this return too.
      sessions.push(undefined);
    }
    tabs[name] = load(false);
    const result = other ? "akun-lain" : "ok";
    const tab = tabs[name];
    if (asked) {
      // Until the last question is answered or the card closes.
      tab.asked = true;
      void tab.account.toConfirm(asked, result).then((said) => (tab.asked = said === "sure"));
    } else {
      void tab.account.look(result);
    }
  };

  const steps: Record<string, (name: TabName, what: string) => string> = {
    Shift(name, star) {
      tabs[name].store.finishShift(stageOf(star), {
        served: 5,
        wrongFirstTries: 2,
        stars: 2,
        gold: false,
      });
      return "Shift";
    },
    Trigger: (name) => (void tabs[name].account.sync(), "Trigger"),
    OpenCard: (name) => (void tabs[name].account.look(), "OpenCard"),
    Choose(name, which) {
      void (which === "combine" ? tabs[name].account.combine() : tabs[name].account.useAccount());
      return "Choose";
    },
    TapSignOut(name) {
      const tab = tabs[name];
      tab.leaving = true;
      void tab.account.signOut().finally(() => (tab.leaving = false));
      return "TapSignOut";
    },
    ToGoogle(name, why) {
      unload(name);
      if (why === "delete") {
        tabs[name].account.signInToDelete();
      } else {
        tabs[name].account.signIn();
      }
      return "ToGoogle";
    },
    Back: (name, parent) => (back(name, parent), "Back"),
    Reload(name) {
      unload(name);
      tabs[name] = load(false);
      if (save().profileId !== null || items.has(ACCOUNT_KEY)) {
        void tabs[name].account.sync();
      }
      return "Reload";
    },
    TapDelete(name) {
      const tab = tabs[name];
      void tab.account.deleteAccount().then(() => (tab.asked = tab.account.confirming()));
      return "TapDelete";
    },
    Keep: (name) => (tabs[name].account.keep(), (tabs[name].asked = false), "Keep"),
    // The Worker's next statement for a request of this tab: by its kind, else the oldest.
    Serve(name, kind) {
      const request = waiting(name).find((it) => it.at !== "done" && (!kind || it.kind === kind))!;
      return work(request, kind === "remove" && name === "t2");
    },
    // The phone gives up on a request, which the Worker may still handle.
    Fail(name, kind) {
      const request = waiting(name).find((it) => !it.failed && (!kind || it.kind === kind))!;
      giveUp(request);
      request.failed = true;
      request.at = "done";
      request.answer = request.trouble("offline");
      return "Fail";
    },
    Hear(name, kind) {
      const request = waiting(name).find((it) => it.at === "done" && (!kind || it.kind === kind))!;
      requests.splice(requests.indexOf(request), 1);
      if (
        (request.kind === "signOut" && request.answer === undefined) ||
        request.answer === "deleted"
      ) {
        cookie = 0;
      }
      request.hear(request.answer);
      return "Hear";
    },
    ServeLate() {
      const request = late.shift()!;
      while (request.at !== "done") {
        work(request);
      }
      return "ServeLate";
    },
    OtherPhone: (_, star) => (accounts.a1.stars.add(star), "OtherPhone"),
    OtherPhoneDeletes: () => (wipe("a1"), "OtherPhoneDeletes"),
    SessionEnds: () => ((sessions[cookie] = undefined), "SessionEnds"),
  };

  // What can happen now: the buttons that the card shows, and the requests on their way.
  const may = (star: string): ReadonlyArray<Step> => {
    flush();
    const steps: Array<Step> = [];
    const guest = save().profileId === null;
    const marked = items.has(ACCOUNT_KEY);
    const now = sessions[cookie];
    if (accounts.a1.there === "live") {
      steps.push(["OtherPhone", "", star], ["OtherPhoneDeletes"]);
    }
    if (now) {
      steps.push(["SessionEnds"]);
    }
    if (late.length > 0) {
      steps.push(["ServeLate"]);
    }
    for (const name of ["t1", "t2"] as const) {
      const { account, away, leaving, asked } = tabs[name];
      if (away) {
        steps.push(["Reload", name], ["Back", name, "B"], ...often(4, ["Back", name, "A"]));
        // Parent A has two accounts here, not three.
        if (accounts.a2.there === "deleted") {
          steps.splice(steps.length - 4, 4);
        }
        continue;
      }
      const view = account.view();
      const signedIn = view?.show === "signedIn";
      const answering = account.sending() !== undefined;
      const mine = waiting(name);
      const asking = mine.some(({ kind }) => kind === "me");
      steps.push(["Shift", name, star], ["Reload", name]);
      if (!guest || marked) {
        steps.push(["Trigger", name]);
        // After "Lanjut" the card of the last question is there instead.
        if (!asking && !leaving && !answering && !asked) {
          steps.push(["OpenCard", name]);
        }
      }
      if (signedIn && account.question() && !answering) {
        steps.push(["Choose", name, "combine"], ["Choose", name, "account"]);
      }
      if (signedIn && !leaving && !asked && !answering) {
        steps.push(["TapSignOut", name], ["ToGoogle", name, "delete"]);
      }
      if (view ? !signedIn : guest && !marked) {
        steps.push(["ToGoogle", name, "-"]);
      }
      if (account.confirming() && !answering) {
        steps.push(["TapDelete", name], ["Keep", name]);
      }
      for (const { at, kind } of mine) {
        // Often, so that a run gets somewhere.
        steps.push(...often(6, [at === "done" ? "Hear" : "Serve", name, kind]));
      }
      if (mine.some(({ failed }) => !failed)) {
        steps.push(["Fail", name]);
      }
    }
    return steps;
  };

  return {
    tabs,
    late,
    waiting,
    state,
    may,
    // Everything that happened, as `everystate conform` reads it.
    log,
    accounts,
    session: () => sessions[cookie],
    async step([action, name = "t1", what = ""]: Step) {
      const did = steps[action]!(name as TabName, what);
      await settle();
      log.push({ action: did, state: state() });
    },
  };
}
