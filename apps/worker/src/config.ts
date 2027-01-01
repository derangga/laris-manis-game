import { ALCHEMY_DEV } from "alchemy/Phase";
import * as Config from "effect/Config";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";

const entries = (list: string) =>
  list
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");

// "localhost:5173" has the origin "null", which a sandboxed page sends too.
const isWebAddress = (entry: string) =>
  URL.canParse(entry) && ["http:", "https:"].includes(new URL(entry).protocol);

const AddressList = Schema.String.check(
  Schema.makeFilter((list) => entries(list).every(isWebAddress), {
    expected: "http or https addresses, separated by commas",
  }),
);

// Empty when not set.
const setting = (name: string) => Config.String(name).pipe(Config.withDefault(""));

// Redacted, so that an error about it does not hold it.
const CookieKey = Schema.Redacted(
  Schema.String.check(
    Schema.makeFilter((key) => key === "" || new TextEncoder().encode(key).length >= 32, {
      expected: "at least 32 bytes",
    }),
  ),
);

const google = Config.all({
  clientId: setting("GOOGLE_CLIENT_ID"),
  clientSecret: setting("GOOGLE_CLIENT_SECRET").pipe(Config.map(Redacted.make)),
  cookieKey: Config.schema(CookieKey, "COOKIE_KEY").pipe(Config.withDefault(Redacted.make(""))),
}).pipe(
  // All three, or Google sign-in is not set up.
  Config.map((all) =>
    [all.clientId, Redacted.value(all.clientSecret), Redacted.value(all.cookieKey)].includes("")
      ? Option.none()
      : Option.some(all),
  ),
);

export type GoogleSettings = Config.Success<typeof google>;

// Read when the Worker starts, so Alchemy binds each value that is set.
export const appConfig = (stage: string) =>
  Config.all({
    // Empty means the Worker's own address.
    appOrigins: Config.schema(AddressList, "APP_ORIGIN").pipe(
      Config.withDefault(""),
      Config.map((list) => entries(list).map((entry) => new URL(entry).origin)),
    ),
    google,
    // A deployed Worker takes this from a setting, so the stage is checked too.
    alchemyDev: ALCHEMY_DEV,
    devAuth: Config.Boolean("DEV_AUTH").pipe(Config.withDefault(false)),
    secureCookie: Config.Boolean("SESSION_COOKIE_SECURE").pipe(Config.withDefault(true)),
  }).pipe(
    Config.map(({ appOrigins, google, alchemyDev, devAuth, secureCookie }) => {
      const localDev = alchemyDev && stage !== "prod";
      return {
        appOrigins,
        google,
        devSignIn: localDev && devAuth,
        secureCookies: !localDev || secureCookie,
      };
    }),
  );
