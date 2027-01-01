import * as Config from "effect/Config";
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

// Read when the Worker starts, so Alchemy binds each value that is set.
export const AppConfig = Config.all({
  // Empty means the Worker's own address.
  appOrigins: Config.schema(AddressList, "APP_ORIGIN").pipe(
    Config.withDefault(""),
    Config.map((list) => entries(list).map((entry) => new URL(entry).origin)),
  ),
});
