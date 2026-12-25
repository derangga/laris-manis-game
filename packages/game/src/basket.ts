// The orders of World 4. Loaded only with the minimarket, so nothing here is in the first download.
import { addBasket, totalOf } from "./customer";
import type { Item, Look, Order, Random } from "./customer";
import { money } from "./money";
import type { Money } from "./money";
import { present } from "./present";
// 4-3 and 4-4 have two queues.
import "./queues";
import type { Stage } from "./stages";

const NOTES: ReadonlyArray<Money> = [20, 50, 100].map(money);
// Only a kind that never costs more than this comes in a bundle.
const MOST_IN_BUNDLE = 10;

// Everyone from the earlier worlds but the bride and groom, mixed so that a short shift has some of
// each world.
const PEOPLE: ReadonlyArray<Look> = [
  "ojek",
  "pos",
  "ibu",
  "koki",
  "guru",
  "kid",
  "tante",
  "kribo",
  "bapak",
  "kakek",
  "adik",
];

function pickBasket(
  { prices, bundle, singles, total: [min, max] }: Extract<Stage, { bundle: object }>,
  random: Random,
): Order {
  for (;;) {
    const left = [...prices];
    // Each item of an order is another kind.
    const take = (offers: Stage["prices"]): Item => {
      const offer = present(offers[random([0, offers.length - 1])], "an item");
      left.splice(left.indexOf(offer), 1);
      const [kind, price] = offer;
      return { kind, price: money(random(price)), revealed: false };
    };
    const group = take(left.filter(([, [, most]]) => most <= MOST_IN_BUNDLE));
    // The bundle is always the first item.
    const items = [
      { ...group, count: random(bundle) },
      ...Array.from({ length: singles }, () => take(left)),
    ];
    const total = totalOf(items);
    // A total that is a note would leave no change.
    if (total >= min && total <= max && !NOTES.includes(total)) {
      return {
        items,
        payment: present(
          NOTES.find((note) => note > total),
          "a note",
        ),
      };
    }
  }
}

// Registers itself, so that importing this file is all a world or a test has to do.
addBasket({ pick: pickBasket, people: PEOPLE });
