// The orders of World 5. Loaded only with the hypermarket, so nothing here is in the first download.
import { addDeals, paidPieces, totalOf } from "./customer";
import type { Item, Line, Look, Order, Random } from "./customer";
import { money } from "./money";
import type { Money } from "./money";
import { present } from "./present";
import type { Deal, ItemKind, Stage, StageId } from "./stages";

// What a customer pays with: the smallest one above the total.
const AMOUNTS: ReadonlyArray<Money> = [50, 100, 150, 200].map(money);

const DISCOUNTED: Readonly<Record<Deal, ReadonlyArray<ItemKind>>> = {
  half: ["bola", "payung", "tas"],
  free: ["kauskaki", "buku", "kaus"],
};
const BIG: ReadonlySet<ItemKind> = new Set(["kipas", "penanak"]);
const PIECES = [3, 6] as const;

export const isBig = (kind: ItemKind): boolean => BIG.has(kind);

const isNormal = (kind: ItemKind): boolean =>
  !isBig(kind) && !DISCOUNTED.half.includes(kind) && !DISCOUNTED.free.includes(kind);

// The notes of a payment: there are none of 150 or 200.
export const notesOf = (payment: Money): ReadonlyArray<Money> =>
  payment > 100 ? [money(100), money(payment - 100)] : [payment];

// The older customers, and those of World 5 who have a stage behind them, mixed so that nobody new
// is among the first five.
const PEOPLE: ReadonlyArray<Look> = [
  "satpam",
  "koki",
  "tante",
  "bapak",
  "dino",
  "kupon",
  "kakek",
  "adik",
  "kembar",
  "guru",
  "ibu",
  "lari",
  "gamer",
  "ojek",
  "kid",
  "koper",
  "pos",
  "kribo",
  "pantai",
];
// The stage in which each of them is new. They come to the later ones.
const SINCE: Partial<Record<Look, StageId>> = { kupon: "5-1", kembar: "5-2", gamer: "5-3" };

const people = (stage: StageId): ReadonlyArray<Look> =>
  PEOPLE.filter((look) => (SINCE[look] ?? "") < stage);

function pickDeal(
  { prices, deals, singles, big, total: [min, max] }: Extract<Stage, { deals: object }>,
  random: Random,
): Order {
  // Drawn once, so that drawing an order again does not favour one discount.
  const deal = present(deals[random([0, deals.length - 1])], "a discount");
  for (;;) {
    const left = [...prices];
    // Each item of an order is another kind. A price is a multiple of `step`.
    const take = (fits: (kind: ItemKind) => boolean, step = 1): Item => {
      const offers = left.filter(([kind]) => fits(kind));
      const offer = present(offers[random([0, offers.length - 1])], "an item");
      left.splice(left.indexOf(offer), 1);
      const [kind, [least, most]] = offer;
      const price = money(random([Math.ceil(least / step), Math.floor(most / step)]) * step);
      return { kind, price, revealed: false };
    };
    // The discounted one is always the first item.
    const first = take((kind) => DISCOUNTED[deal].includes(kind), deal === "half" ? 2 : 1);
    const items: Array<Item> = [
      { ...first, ...(deal === "free" && { count: random(PIECES) }), deal },
      ...(big ? [take(isBig, 5)] : []),
      ...Array.from({ length: big && deal === "free" ? 0 : singles }, () => take(isNormal)),
    ];
    const total = totalOf(items);
    // A total that is an amount would leave no change.
    if (total >= min && total <= max && !AMOUNTS.includes(total)) {
      return {
        items,
        payment: present(
          AMOUNTS.find((amount) => amount > total),
          "an amount",
        ),
      };
    }
  }
}

// The discount first, and then the other items are added one at a time.
function linesOfDeal(items: ReadonlyArray<Item>): ReadonlyArray<Line> {
  const [first, ...others] = items;
  const { price, count = 1, deal } = present(first, "a discounted item");
  const paid = paidPieces(count);
  const lines: Array<Line> =
    deal === "half"
      ? [{ op: ":", item: 0, price, answer: money(price / 2) }]
      : [
          { op: "free", item: 0, count, answer: money(paid) },
          { op: "×", item: 0, count: paid, price, answer: money(paid * price) },
        ];
  others.forEach((other, at) => {
    const sum = present(lines.at(-1), "a line").answer;
    const answer = money(sum + other.price);
    lines.push({ op: "+", item: at + 1, parts: [sum, other.price], answer });
  });
  return lines;
}

// Registers itself, so that importing this file is all a world or a test has to do.
addDeals({ pick: pickDeal, lines: linesOfDeal, people });
