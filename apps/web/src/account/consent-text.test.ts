// The words that a parent agrees to are the words of docs/privacy-and-consent.md section 1. A change
// of either needs the other, and a new CONSENT_VERSION once a parent has agreed to a text.
import { CONSENT_VERSION } from "@laris/protocol/api";
import { expect, test } from "bun:test";
import messages from "../../messages/id.json";

// In the order of the page.
const TEXT = [
  messages.account_parents,
  messages.consent_intro,
  messages.consent_stored,
  messages.consent_stored_email,
  messages.consent_stored_player,
  messages.consent_stored_stars,
  messages.consent_stored_time,
  messages.consent_not_stored,
  messages.consent_not_stored_child,
  messages.consent_not_stored_answers,
  messages.consent_delete,
  messages.consent_decline,
  messages.consent_read
    .replace("{terms}", messages.title_terms)
    .replace("{privacy}", messages.settings_privacy),
  messages.consent_agree,
  `[${messages.consent_no}] [${messages.consent_yes}]`,
];

test("the consent text is the quote of the document, for this version", async () => {
  const doc = await Bun.file(
    new URL("../../../../docs/privacy-and-consent.md", import.meta.url),
  ).text();
  const section = doc.split("\n## ")[1] ?? "";
  expect(section.split("\n")[0]).toBe(`1. Consent text, version ${CONSENT_VERSION}`);
  const quoted = section.split("\n").flatMap((line) => {
    const words = line.replace(/^>( (- |☐ )?)?/, "").replaceAll("**", "");
    return line.startsWith(">") && words !== "" ? [words] : [];
  });
  expect(quoted).toEqual(TEXT);
});
