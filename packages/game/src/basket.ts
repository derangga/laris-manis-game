// The orders of World 4. Loaded only with the minimarket, so nothing here is in the first download.
import { addBasket, totalOf } from "./customer";
import type { Customer, Item, Look, Missing, Order, Random, ShelfAction } from "./customer";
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

const SHELF = 6;

// The missing item of an order, and six kinds on a shelf, one of them its kind. Items of the order
// keep their price there, so the shelf never contradicts a tag.
function pickShelf(prices: Stage["prices"], items: ReadonlyArray<Item>, random: Random): Missing {
  const item = random([0, items.length - 1]);
  const wanted = present(items[item], "the missing item");
  const left = prices.filter(([kind]) => kind !== wanted.kind);
  const shelf = Array.from({ length: SHELF - 1 }, () => {
    const [drawn] = left.splice(random([0, left.length - 1]), 1);
    const [kind, price] = present(drawn, "a kind");
    const ordered = items.find((other) => other.kind === kind);
    return { kind, price: ordered?.price ?? money(random(price)) };
  });
  shelf.splice(random([0, SHELF - 1]), 0, { kind: wanted.kind, price: wanted.price });
  return { item, shelf, noPrice: false, open: false, wrong: 0 };
}

// The position of the missing item's kind on the shelf.
const sought = ({ items }: Customer, { item, shelf }: Missing): number => {
  const { kind } = present(items[item], "the missing item");
  return shelf.findIndex((offer) => offer.kind === kind);
};

// Where Nenek points on the shelf, from the third wrong tap on.
export function pointed(customer: Customer): number | undefined {
  const { missing } = customer;
  return missing && missing.wrong >= 3 ? sought(customer, missing) : undefined;
}

function look(customer: Customer, action: ShelfAction): Partial<Customer> | undefined {
  const { items } = customer;
  const missing = present(customer.missing, "a missing price");
  const { item, shelf, noPrice, open, wrong } = missing;
  if (action.kind === "openShelf") {
    const found = present(items[item], "the missing item").revealed;
    return noPrice && !open && !found ? { missing: { ...missing, open: true } } : undefined;
  }
  if (!open || (action.kind === "lookUp" && !shelf[action.item])) {
    return undefined;
  }
  if (action.kind === "closeShelf") {
    return { missing: { ...missing, open: false } };
  }
  if (action.item !== sought(customer, missing)) {
    return { missing: { ...missing, wrong: wrong + 1 } };
  }
  return {
    items: items.map((one, at) => (at === item ? { ...one, revealed: true } : one)),
    missing: { ...missing, open: false },
  };
}

function pickBasket(
  { prices, bundle, singles, total: [min, max], missing }: Extract<Stage, { bundle: object }>,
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
        // Drawn after the order, so the orders of a seed do not change with it.
        ...(missing && { missing: pickShelf(prices, items, random) }),
      };
    }
  }
}

// Registers itself, so that importing this file is all a world or a test has to do.
addBasket({ pick: pickBasket, people: PEOPLE, look });
