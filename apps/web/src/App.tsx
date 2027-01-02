import { earnsBadge, newestWorld, worldOf, worldStars } from "@laris/game/progress";
import type { Outcome } from "@laris/game/progress";
import { isStageId, STAGES } from "@laris/game/stages";
import type { Stage, StageId } from "@laris/game/stages";
import { createEffect, createSignal, Match, onSettled, Show, Switch } from "solid-js";
import type { Component } from "solid-js";
import type { SignInResult } from "@laris/protocol/api";
import type * as AccountCardModule from "./account/AccountCard";
import { intent } from "./account/intent";
import type { Intent } from "./account/intent";
import { mark } from "./account/mark";
import type * as NoticeModule from "./account/NoticeCard";
import {
  accountAsked,
  accountChanged,
  accountTold,
  openAccount,
  questionWaits,
  takeResult,
  tellAccount,
} from "./account/open";
import type { Told } from "./account/open";
import { WARUNG_MAP } from "./map/art";
import { MapScreen } from "./map/MapScreen";
import { preloadMap } from "./map/VillageMap";
import type * as Card from "./message/MessageCard";
import { Messages } from "./message/Messages";
import { waitNote } from "./message/wait-note";
import { playtest } from "./playtest/playtest";
import type * as SaveLogModule from "./playtest/SaveLog";
import { present } from "./present";
import { TestLabel } from "./playtest/TestLabel";
import { save } from "./save/app";
import { dropOldEntry } from "./shift/back";
import { putSettingsAside, settingsShown, showSettings } from "./settings/open";
import { musicOf } from "./sound/screens";
import { playMusic, setEffects, setMusic } from "./sound/sound";
import { fetchBimo } from "./shift/view";
import { TitleScreen } from "./title/TitleScreen";
import { enterLandscape } from "./turn/enter-landscape";
import { blocked, watchTurn } from "./turn/portrait";
import type { Story } from "./story/before";
import type * as Turn from "./turn/TurnPhoneScreen";
import { wayBack } from "./way-back";
import type { Left } from "./way-back";
import type { WorldMap } from "./world/set";

// A screen downloaded on its own, and kept here once it is in.
type LazyScreen<T> = {
  readonly load: () => Promise<T>;
  module?: T;
};
const lazyScreen = <T,>(load: () => Promise<T>): LazyScreen<T> => ({ load });
const openingScreen = lazyScreen(() => import("./opening/OpeningScreen"));
const choosingScreen = lazyScreen(() => import("./title/ChoosePlayerScreen"));
// A shift, its results and the renderer.
const playScreen = lazyScreen(() => import("./shift/Play"));
const badgeScreen = lazyScreen(() => import("./badge/BadgeScreen"));
const saveLog = lazyScreen(() => import("./playtest/SaveLog"));
// The account, which brings Effect and the contract: only for who asked for it (account/open.ts).
const accountCard = lazyScreen(() => import("./account/AccountCard"));
const accountNotice = lazyScreen(() => import("./account/NoticeCard"));

// Keeps the module for the screen that shows it.
const fetchScreen = <T,>(lazy: LazyScreen<T>) =>
  lazy.load().then((loaded) => (lazy.module = loaded));

// The set of a stage's world, which the chunk of a shift downloads.
const loadWorld = (stage: StageId) => () =>
  fetchScreen(playScreen).then((play) => play.loadSet(stage, child()));

// A map needs only the set, and a phone that cannot draw the shop still shows its map.
const loadMap = (stage: StageId) => () =>
  fetchScreen(playScreen).then((play) => play.loadMapSet(stage));

// Scene 9, after 6-4. Its set is in, or comes with it.
const loadEnding = () =>
  Promise.all([import("./story/before"), loadMap("6-4")()]).then(([{ storyAgain }, set]) =>
    storyAgain(present(set.scenes?.end, "the ending")),
  );

// World 6 may not speak of the first warung, which the card for no internet does.
const offline = (stage: StageId) => (stage.startsWith("6-") ? "offlineBranch" : "offline");
// A World 1 stage that did not download leaves no warung to play at.
const offlineStage = (stage: StageId) =>
  stage.startsWith("1-") ? "offlineWarung" : offline(stage);

// "returning": nothing yet, under the loading screen, until the map that a parent left is in.
type Screen = "returning" | "title" | "opening" | "choosing" | "story" | "map" | "badge" | StageId;

const data = () => save.state().data;
// Tala until a child is chosen.
const child = () => data().player ?? "tala";

const NOTE_AFTER_MS = 800;
// The last tap that asked for what is on its way. A later tap gives it up.
type Wish = { asked: number };

// A click or a close reaches the window from an element.
const isElement = (target: EventTarget | null): target is Element =>
  target !== null && "closest" in target;

// The map of a stage's world, if it is in. World 1's is in without its set.
const mapOf = (stage: StageId) =>
  stage.startsWith("1-") ? WARUNG_MAP : playScreen.module?.setFor(stage)?.map;

// After a deploy the card's file has another name, and only the newer version can fetch it.
const noAccountCard = (retry: (reload: Card.Reload) => void) =>
  tellAccount({ message: navigator.onLine ? "unavailable" : "offline", retry });

// Asks the server only when there may be a session, so that a guest downloads none of the account.
const askAccount = async (result?: SignInResult) => {
  if (!mark.has() && !data().profileId) {
    return undefined;
  }
  return import("./account/app").then(
    ({ account }) => account.look(result),
    () => undefined,
  );
};

const deletedSince = (asked: Intent) =>
  import("./account/app").then(
    ({ account }) => account.deletedSince(asked),
    // Without the account's code nothing is known of it.
    (): "unknown" => "unknown",
  );

const sendToAccount = () => accountChanged(data().profileId);

// Back from Google or a page for parents by the back button, the page may be the one that left.
const comeBack = (event: PageTransitionEvent) => {
  if (event.persisted) {
    intent.remove();
    wayBack.take();
    mark.sync();
    void askAccount();
  }
};

// The game: the title, the opening, the choice of a child, a world's map, a scene before a map or a shift,
// one stage being played, or the badge.
// There is no router. Only a shift adds to the history, so that Back does not leave it.
export function App() {
  // Back from a page for parents.
  const left = wayBack.take();
  const [screen, setScreen] = createSignal<Screen>(
    left?.map && data().player ? "returning" : "title",
  );
  const [upright, setUpright] = createSignal(blocked());
  const stage = () => {
    const shown = screen();
    return isStageId(shown) ? shown : undefined;
  };

  // Every tap and closed card, so that a slow download opens its screen only if neither came after.
  let taps = 0;
  const isWanted = ({ asked }: Wish) => asked === taps;
  // The one stage, map or ending on its way, by what was asked for.
  let pending: (Wish & { readonly key: string; hideNote?: () => void }) | undefined;
  // Once it is shown, has failed or is given up.
  const forget = () => {
    pending?.hideNote?.();
    pending = undefined;
  };
  const forgetGivenUp = () => {
    if (pending && pending.asked !== taps) {
      forget();
    }
  };
  // Not the turn-phone screen's: turning the phone takes back nothing that was asked for.
  const count = (event: Event) => {
    if (!(isElement(event.target) && event.target.closest(".turn"))) {
      taps++;
      // After the button's own handler, which may ask for the same again.
      setTimeout(() => {
        forgetGivenUp();
        // A download that hangs must not keep the music and Nenek's messages away.
        setLoading((wishes) => (wishes.every(isWanted) ? wishes : wishes.filter(isWanted)));
      });
    }
  };
  // Starts what `key` names, and says so if it takes long. Asked for again while on its way, it goes
  // on as before: a new start would wait from the beginning.
  // `reload`: given by "Coba lagi", and tried first. It is part of what is asked for, so it has the
  // same note and a later tap calls it off.
  const request = async (
    key: string,
    start: (wish: Wish) => void | Promise<void>,
    reload?: Card.Reload,
  ) => {
    // Only this tap came since, and it asks for the same.
    if (pending?.key === key && pending.asked === taps - 1) {
      pending.asked = taps;
      return;
    }
    forget();
    const mine: NonNullable<typeof pending> = { key, asked: taps };
    pending = mine;
    const late = setTimeout(() => {
      if (pending === mine) {
        mine.hideNote = waitNote();
      }
    }, NOTE_AFTER_MS);
    const wanted = () => taps === mine.asked;
    try {
      if (!reload || (!(await reload(wanted)) && wanted())) {
        await start(mine);
      }
    } finally {
      clearTimeout(late);
      if (pending === mine) {
        forget();
      }
    }
  };

  // Screens on their way.
  const [loading, setLoading] = createSignal<ReadonlyArray<Wish>>([]);

  // The screen before stays until the download is in. After a failed one, the next tap tries again.
  const open = async <T,>(
    lazy: LazyScreen<T>,
    show: (loaded: T) => Screen | void | Promise<void>,
    failed?: (why: string) => void,
    wish: Wish = { asked: taps },
  ) => {
    setLoading((wishes) => [...wishes, wish]);
    try {
      let loaded: T;
      try {
        loaded = await fetchScreen(lazy);
      } catch (error) {
        if (taps === wish.asked) {
          failed?.(String(error));
        }
        return;
      }
      if (taps === wish.asked) {
        await show(loaded);
      }
    } finally {
      setLoading((wishes) => wishes.filter((other) => other !== wish));
    }
  };

  // Nenek's card for a world that did not download, or that cannot be drawn here.
  const [trouble, setTrouble] = createSignal<{
    message: ReturnType<typeof offlineStage> | "cannotDraw";
    retry?: (reload: Card.Reload) => void;
    loaded: typeof Card;
  }>();
  const tellTrouble = (
    message: ReturnType<typeof offlineStage> | "cannotDraw",
    retry?: (reload: Card.Reload) => void,
  ) => {
    const asked = taps;
    void import("./message/MessageCard").then(
      (loaded) => {
        if (taps === asked) {
          setTrouble({ message, ...(retry && { retry }), loaded });
        }
      },
      () => {},
    );
  };
  // The account card, and Nenek's card for the account.
  const [accountShown, setAccountShown] = createSignal<{
    result: SignInResult | undefined;
    // The account that the parent came back to delete.
    asked?: Intent | undefined;
    loaded: typeof AccountCardModule;
  }>();
  createEffect(
    () => accountShown() !== undefined,
    (shown) => putSettingsAside(shown),
  );
  const [accountNote, setAccountNote] = createSignal<{
    told: Told;
    loaded: typeof NoticeModule;
  }>();
  createEffect(accountTold, (told) => {
    if (told) {
      void fetchScreen(accountNotice).then(
        (loaded) => setAccountNote({ told, loaded }),
        () => {},
      );
    }
  });
  // For a tap: given up, like a screen, if another tap comes while it downloads.
  const showAccount = (reload?: Card.Reload) =>
    void request(
      "account",
      (wish) =>
        open(
          accountCard,
          (loaded) => {
            setAccountShown({ result: undefined, loaded });
          },
          () => noAccountCard(showAccount),
          wish,
        ),
      reload,
    );
  createEffect(accountAsked, (asked) => {
    if (asked) {
      showAccount();
    }
  });
  // The answer after Google is shown once, whatever was tapped meanwhile: the address no longer has it.
  const showReturned = async (result: SignInResult, asked?: Intent, reload?: Card.Reload) => {
    if (reload && (await reload(() => true))) {
      return;
    }
    await fetchScreen(accountCard).then(
      (loaded) => setAccountShown({ result, asked, loaded }),
      () => noAccountCard((again) => void showReturned(result, asked, again)),
    );
  };
  // Anyone can send this address, so a parent who is signed in is shown that instead. After "Hapus
  // akun", the parent also hears that nothing was deleted.
  const tellNotSignedIn = async (result: SignInResult, asked?: Intent) => {
    const seen = await askAccount(result);
    if (seen?.show === "signedIn") {
      await showReturned(result, asked);
      return;
    }
    // Before any text that says that nothing was deleted.
    const found = asked && (await deletedSince(asked));
    if (found) {
      tellAccount({ message: found });
    } else if (seen?.show === "offline" || seen?.show === "unavailable") {
      const kept = seen.show === "offline" ? "keptOffline" : "keptStuck";
      tellAccount({
        message: asked ? kept : seen.show,
        retry: () => void tellNotSignedIn(result, asked),
      });
    } else {
      tellAccount({ message: asked ? "keptSignedOut" : "notSignedIn" });
    }
  };
  // Back from Google, or with a session that may still be there.
  const startAccount = () => {
    const result = takeResult(window);
    // On every start, so that no later visit finds it.
    const asked = intent.take();
    if (result === "ok" || result === "akun-lain") {
      void showReturned(result, asked);
    } else if (result) {
      void tellNotSignedIn(result, asked);
    } else {
      // Nobody waits for this answer, so the title's model goes first.
      void globalThis.titleIn.then(sendToAccount);
    }
  };
  // The account's cards wait for the title or a map: never over a shift or a scene. Set after that
  // screen is in the page, as a card takes its scale from it.
  const [calm, setCalm] = createSignal(false);
  // An effect may return only a cleanup, and a setter returns its value: that stops every update in dev.
  createEffect(
    () => !upright() && (screen() === "title" || screen() === "map"),
    (next) => void setCalm(next),
  );
  // The card for a question, which comes by itself: nobody tapped, so no later tap gives it up, and a
  // card that is open stays. The question can go while the card waits for its screen or downloads, and
  // then none comes. If it does not download, the next title or map tries again.
  createEffect(
    () => questionWaits() && calm(),
    (due) => {
      if (due) {
        void fetchScreen(accountCard).then(
          (loaded) => {
            if (questionWaits() && calm()) {
              setAccountShown((shown) => shown ?? { result: undefined, loaded });
            }
          },
          () => {},
        );
      }
    },
  );

  // "Keluar" on a map clears the child, and then the title comes, as for a new player.
  createEffect(
    () => screen() === "map" && data().player === null,
    (cleared) => {
      if (cleared) {
        showSettings(false);
        setScreen("title");
      }
    },
  );

  // Chosen here or brought by an account, so that his next shift needs no internet.
  createEffect(
    () => data().player,
    (player, before) => {
      // This runs at every write of the save, also with the same child.
      if (player === "bimo" && before !== "bimo") {
        fetchBimo();
      }
    },
  );

  // The scene on the way to a map or a shift.
  const [told, setTold] = createSignal<{
    Tale: Component<{ onDone: () => void }>;
    next: () => void;
  }>();
  // `next`, after the scene before it if that is due. `stage`: the one the scene comes before.
  const after = (
    scene: (() => Promise<{ readonly story: Story }>) | undefined,
    stage: StageId,
    next: () => void,
    wish: Wish,
  ) => {
    // With a star there, nothing is downloaded.
    if (!scene || data().progress[stage]) {
      return next();
    }
    return open(
      { load: async () => (await import("./story/before")).storyBefore(stage, scene) },
      (Tale) => (Tale ? (setTold({ Tale, next }), setScreen("story")) : next()),
      next,
      wish,
    );
  };
  // A scene on its own, and then `next`.
  const play = (
    load: () => Promise<Component<{ onDone: () => void }>>,
    next: () => void,
    failed?: () => void,
    wish?: Wish,
  ) => open({ load }, (Tale) => (setTold({ Tale, next }), setScreen("story")), failed, wish);
  // From the shift that first passes 6-4 until the ending or another stage is asked for. Nothing is
  // saved.
  let endingDue = false;
  // A shift needs the screen and the set of its world.
  const openStage = (stage: StageId, reload?: Card.Reload) => {
    // A tap past a slow badge gave up the ending too. It must not come after another shift.
    endingDue = false;
    void request(
      stage,
      (wish) =>
        open(
          { load: loadWorld(stage) },
          () =>
            after(
              playScreen.module?.setFor(stage)?.scenes?.[stage],
              stage,
              () => setScreen(stage),
              wish,
            ),
          (why) =>
            why === "CannotDraw"
              ? tellTrouble("cannotDraw")
              : tellTrouble(offlineStage(stage), (again) => openStage(stage, again)),
          wish,
        ),
      reload,
    );
  };

  // The world whose map is shown, or was last.
  const [map, setMap] = createSignal<WorldMap>(WARUNG_MAP);
  const showMap = (shown: WorldMap) => {
    setMap(shown);
    setScreen("map");
  };
  // The cards to open again, once their screen is in and the phone is held sideways.
  const [reopen, setReopen] = createSignal<Left>();
  createEffect(
    () => (calm() ? reopen() : undefined),
    (cards) => {
      if (cards) {
        setReopen(undefined);
        showSettings(cards.settings);
        if (cards.account) {
          openAccount();
        }
      }
    },
  );
  // The links of the game all go to a page for parents. One that opens in a new tab leaves nothing.
  const keepWayBack = (event: MouseEvent) => {
    const newTab = event.metaKey || event.ctrlKey || event.shiftKey;
    if (!newTab && isElement(event.target) && event.target.closest("a")) {
      wayBack.set({
        map: screen() === "map" ? map().world.stages[0] : undefined,
        settings: settingsShown(),
        account: accountShown() !== undefined,
      });
    }
  };
  // Where a parent was before a page for parents. The map comes without the scene before it.
  const goBackTo = async (left: Left) => {
    if (left.map && screen() === "returning") {
      // The game is in, though it shows nothing yet, so the loading screen gives up after 8 seconds.
      globalThis.loaded?.("game");
      const shown =
        mapOf(left.map) ??
        (await Promise.race([
          loadMap(left.map)().then(
            (set) => set.map,
            () => undefined,
          ),
          globalThis.titleIn.then(() => undefined),
        ]));
      if (shown) {
        showMap(shown);
        // The loading screen waits for the title, which does not come.
        globalThis.loaded?.("picture");
        globalThis.loaded?.("title");
      } else {
        setScreen("title");
      }
    }
    // Not while the loading screen waits.
    await globalThis.titleIn;
    setReopen(left);
  };
  // A world's map, after its scene if that is due.
  const arrive = (shown: WorldMap, wish: Wish) => {
    const first = shown.world.stages[0];
    return after(playScreen.module?.setFor(first)?.scenes?.map, first, () => showMap(shown), wish);
  };
  // The map of the world a stage is in.
  const openMap = (stage: StageId, reload?: Card.Reload): void => {
    void request(
      `map ${stage}`,
      (wish) => {
        const known = mapOf(stage);
        if (known) {
          return arrive(known, wish);
        }
        return open(
          { load: loadMap(stage) },
          (set) => arrive(present(set.map, "the map of a world"), wish),
          () => {
            // World 1's map is behind the card, so the child can always play.
            if (screen() !== "map") {
              showMap(WARUNG_MAP);
            }
            tellTrouble(offline(stage), (again) => openMap(stage, again));
          },
          wish,
        );
      },
      reload,
    );
  };
  const openNewest = () => openMap(newestWorld(data().progress).stages[0]);

  const tell = () => void open(openingScreen, () => setScreen("opening"));
  const choose = () => void open(choosingScreen, () => setScreen("choosing"));
  // A scene from "Lihat cerita", and then the choice again.
  const retell = (
    load: () => Promise<Component<{ onDone: () => void }>>,
    stage: StageId | undefined,
  ) => void play(load, choose, () => tellTrouble(stage ? offline(stage) : "offline"));

  // The ending, by itself once and again from "Pulang", and then the map.
  const goHome = (failed?: () => void, wish?: Wish) => {
    endingDue = false;
    return play(loadEnding, () => setScreen("map"), failed, wish);
  };
  const pulang = (reload?: Card.Reload) =>
    void request(
      "home",
      (wish) => goHome(() => tellTrouble("offlineBranch", (again) => pulang(again)), wish),
      reload,
    );
  const endingIfDue = () => {
    if (endingDue) {
      void goHome();
    }
  };

  // From the shift that earns the badge until its result is left.
  let badgeDue = false;
  const finish = (stage: StageId, outcome: Outcome) => {
    // Read first. A signal read is stale after the save, until Solid flushes.
    const earned = earnsBadge(data().progress, stage, outcome);
    const home = stage === "6-4" && outcome.stars > 0 && !data().progress[stage];
    save.finishShift(stage, outcome);
    if (home) {
      endingDue = true;
      void loadEnding().catch(() => {});
    }
    if (earned) {
      badgeDue = true;
      void fetchScreen(badgeScreen).catch(() => {});
    }
    return earned;
  };
  const leaveShift = (stage: StageId) => {
    const due = badgeDue;
    badgeDue = false;
    // Its map is in, so this shows it at once, and no scene comes after a shift. It may not be the
    // last one shown: a retry from the card waits for a newer version, and the child can go back a
    // world meanwhile.
    showMap(present(mapOf(stage), "the map of a world"));
    if (!due) {
      return endingIfDue();
    }
    if (badgeScreen.module) {
      return void setScreen("badge");
    }
    // A badge that is slow or fails to download leaves the child on the map, never on the result.
    void open(badgeScreen, () => setScreen("badge"), endingIfDue);
  };

  // The tester's button, only in a playtest. A failed download is tried again at the next map.
  const [saving, setSaving] = createSignal<typeof SaveLogModule>();
  createEffect(screen, (shown) => {
    if (playtest && shown === "map") {
      void fetchScreen(saveLog).then(setSaving, () => {});
    }
  });

  // The sound graph follows the save, from the first moment on.
  createEffect(
    () => data().settings,
    ({ sound, music }) => {
      setEffects(sound);
      setMusic(music);
    },
  );

  createEffect(
    () => musicOf(screen(), loading().length > 0),
    (track) => {
      if (track !== undefined) {
        playMusic(track);
      }
    },
  );

  // Most children hold the phone sideways already, so it is not in the first download.
  const [turn, setTurn] = createSignal<typeof Turn>();
  const loadTurn = () => {
    if (!turn()) {
      void import("./turn/TurnPhoneScreen").then(setTurn, () => {});
    }
  };

  onSettled(() => {
    loadTurn();
    dropOldEntry();
    startAccount();
    if (left) {
      void goBackTo(left);
    }
    // Fetched before they are asked for, so that nobody waits for them. After the title is in, so that
    // its model has the connection first.
    void globalThis.titleIn.then(() => {
      void choosingScreen.load().catch(() => {});
      void playScreen.load().catch(() => {});
      preloadMap();
      // So that it can say when the account does not download.
      void accountNotice.load().catch(() => {});
      if (!data().player) {
        void Promise.all([openingScreen.load(), choosingScreen.load()])
          .then((screens) => screens.forEach((loaded) => loaded.preload()))
          .catch(() => {});
      }
    });
    const unwatch = watchTurn(() => {
      loadTurn();
      setUpright(blocked());
    });
    // Capture runs before the button's own handler, so the tap that asks is already counted.
    addEventListener("click", count, true);
    addEventListener("click", keepWayBack, true);
    // Escape and Android Back close a card without a click. `close` does not bubble.
    addEventListener("close", count, true);
    addEventListener("pageshow", comeBack);
    // Another tab signed in or out.
    addEventListener("storage", mark.sync);
    addEventListener("online", sendToAccount);
    return () => {
      removeEventListener("online", sendToAccount);
      removeEventListener("pageshow", comeBack);
      removeEventListener("storage", mark.sync);
      removeEventListener("click", count, true);
      removeEventListener("click", keepWayBack, true);
      removeEventListener("close", count, true);
      unwatch();
    };
  });

  return (
    <>
      <Switch>
        <Match when={screen() === "title"}>
          <TitleScreen
            child={child()}
            onPlay={() => {
              // A phone or a tablet, as in TurnPhoneScreen.
              if (matchMedia("(pointer: coarse)").matches) {
                void enterLandscape();
              }
              if (data().player) {
                openNewest();
              } else {
                tell();
              }
            }}
          />
        </Match>
        <Match when={screen() === "opening" && openingScreen.module} keyed>
          {(loaded: NonNullable<typeof openingScreen.module>) => (
            <loaded.OpeningScreen onDone={choose} />
          )}
        </Match>
        <Match when={screen() === "choosing" && choosingScreen.module} keyed>
          {(loaded: NonNullable<typeof choosingScreen.module>) => (
            <loaded.ChoosePlayerScreen
              player={data().player}
              onChoose={(player) => {
                save.setPlayer(player);
                openNewest();
              }}
              onBack={data().player ? () => setScreen("map") : undefined}
              onStory={data().player ? retell : undefined}
            />
          )}
        </Match>
        <Match when={screen() === "story" && told()} keyed>
          {({ Tale, next }: NonNullable<ReturnType<typeof told>>) => <Tale onDone={next} />}
        </Match>
        <Match when={screen() === "map" && data().player !== null && map()} keyed>
          {(shown: WorldMap) => (
            <MapScreen
              map={shown}
              progress={data().progress}
              // Only a player with a child gets here.
              player={data().player ?? "bimo"}
              onStart={openStage}
              onWorld={openMap}
              onPlayer={choose}
              onTitle={() => setScreen("title")}
              onHome={() => pulang()}
            />
          )}
        </Match>
        <Match when={screen() === "badge" && badgeScreen.module} keyed>
          {(loaded: NonNullable<typeof badgeScreen.module>) => (
            <loaded.BadgeScreen
              set={playScreen.module?.setFor(map().world.stages[0])}
              onDone={() => {
                setScreen("map");
                endingIfDue();
              }}
            />
          )}
        </Match>
        <Match when={stage()} keyed>
          {(stage: StageId) => {
            // Only `open` shows a stage, and it does so once the download is in.
            const { Play } = present(playScreen.module, "Play");
            const { guided }: Stage = STAGES[stage];
            return (
              <Play
                stage={stage}
                options={{
                  players: "solo",
                  timer: data().settings.timer,
                  patient: false,
                  guided: !!guided && !data().progress[stage],
                }}
                fails={data().failsInARow[stage] ?? 0}
                saved={worldStars(data().progress, worldOf(stage))}
                onFinish={(outcome) => finish(stage, outcome)}
                onMap={() => leaveShift(stage)}
                onNoPicture={() => {
                  leaveShift(stage);
                  tellTrouble("cannotDraw");
                }}
              />
            );
          }}
        </Match>
      </Switch>
      <Messages screen={screen()} upright={upright()} loading={loading().length > 0} />
      <Show when={trouble()} keyed>
        {({ message, retry, loaded }: NonNullable<ReturnType<typeof trouble>>) => (
          <loaded.MessageCard
            message={message}
            onClose={() => setTrouble(undefined)}
            onRetry={retry}
          />
        )}
      </Show>
      <Show when={calm() && accountShown()} keyed>
        {({ result, asked, loaded }: NonNullable<ReturnType<typeof accountShown>>) => (
          <loaded.AccountCard
            result={result}
            asked={asked}
            onClose={() => setAccountShown(undefined)}
          />
        )}
      </Show>
      <Show when={calm() && accountNote()} keyed>
        {({ told, loaded }: NonNullable<ReturnType<typeof accountNote>>) => (
          <loaded.NoticeCard
            message={told.message}
            onRetry={told.retry}
            onClose={(again) => {
              setAccountNote(undefined);
              // Without "Coba lagi", it was "Main sendiri", "Oke" or Escape.
              (again ?? told.leave)?.();
            }}
          />
        )}
      </Show>
      <Show when={screen() === "map" && saving()} keyed>
        {(loaded: NonNullable<typeof saveLog.module>) => <loaded.SaveLog />}
      </Show>
      {/* A preview deploy says so too, though it records nothing by itself. */}
      {(playtest || import.meta.env.VITE_PREVIEW === "true") && <TestLabel />}
      {/* After the screen, so that the screen takes the focus first and gets it back. */}
      <Show when={upright() && turn()} keyed>
        {({ TurnPhoneScreen }: typeof Turn) => <TurnPhoneScreen />}
      </Show>
    </>
  );
}
