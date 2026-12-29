// Everything here is made up: the people, lenders, stores, and amounts.
// Dates are set relative to today so the demo always looks current.
import { project } from "./projection.js";

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const r2 = (n) => Math.round(n * 100) / 100;

// Small seeded generator, so every visit gets the same "random" numbers.
function generator(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export const people = ["Alex", "Sam"];

// Which made-up names belong to which category, bill, or debt when importing.
export const importRules = [
  ["maple court", "b:rent"], ["brightline", "b:internet"], ["northstar mobile", "b:phone"], ["lantern electric", "b:electric"], ["shoreline insurance", "b:insurance"],
  ["birchline", "d:birchline"], ["harborview", "d:harborview"], ["pinecrest", "d:pinecrest"], ["summit lending", "d:summit"], ["cedar auto", "d:cedar"], ["easysplit", "d:easysplit"],
  ["green basket", "s:groceries"], ["corner market", "s:groceries"], ["quickfuel", "s:gas"], ["noodle house", "s:eating"], ["bluebird coffee", "s:eating"],
  ["paws and co", "s:pets"], ["wellspring", "s:medical"], ["movie palace", "s:fun"], ["everything store", "s:shopping"],
];

const stores = {
  groceries: ["Green Basket", "Corner Market"], gas: ["QuickFuel"], eating: ["Noodle House", "Bluebird Coffee"], pets: ["Paws and Co"],
  medical: ["Wellspring Pharmacy"], fun: ["Movie Palace"], shopping: ["Everything Store"],
};

export function sampleTransactions(today = new Date()) {
  const day = (back) => { const d = new Date(today); d.setDate(d.getDate() - back); return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`; };
  return [
    `${day(0)}  Green Basket  -83.17`, `${day(0)}  Bluebird Coffee  -6.45`, `${day(1)}  QuickFuel  -41.02`, `${day(1)}  Pinecrest Store Card payment  -60.00`,
    `${day(2)}  Paycheck deposit  1910.00`, `${day(2)}  Noodle House  -37.88`, `${day(3)}  Lantern Electric  -118.00`, `${day(3)}  Unknown Shop 4471  -24.99`,
  ].join("\n");
}

export function makeDemo(today = new Date()) {
  const random = generator(2026);
  const between = (low, high) => r2(low + random() * (high - low));
  const day = today.getDate();
  const ym = iso(today).slice(0, 7);
  const month = (n) => iso(new Date(today.getFullYear(), today.getMonth() + n, 1)).slice(0, 7);

  const daysInMonth = (n) => new Date(today.getFullYear(), today.getMonth() + n + 1, 0).getDate();

  // id, name, kind, balance, balance at the start, minimum, APR, due day
  const debts = [
    ["easysplit", "EasySplit: laptop", "paylater", 312.5, 1250, 104.17, 0, 5],
    ["foursteps", "FourSteps: headphones", "paylater", 58.75, 235, 58.75, 0, 30],
    ["pinecrest", "Pinecrest Store Card", "card", 684.2, 1430, 45, 0.2899, 12],
    ["birchline", "Birchline Rewards Card", "card", 2418.66, 3890, 86, 0.2474, 21],
    ["harborview", "Harborview Card", "card", 3965.4, 4720, 119, 0.2199, 28],
    ["summit", "Summit Lending personal loan", "loan", 5240.11, 7600, 212.4, 0.1349, 15],
    ["cedar", "Cedar Auto loan", "loan", 8712.9, 11350, 298.35, 0.0689, 24],
  ].map(([id, name, kind, balance, startBalance, min, apr, dueDay], order) => ({
    id, name, kind, balance, startBalance, min, startMin: min, apr, dueDay, order, paidOff: false, balanceAsOf: iso(today), balanceSource: id === "harborview" ? "estimate" : "statement", promoEnds: null, aprAfter: null,
  }));
  Object.assign(debts[4], { apr: 0, promoEnds: month(5), aprAfter: 0.2199 });
  debts.push({ id: "medplan", name: "Dental payment plan", kind: "paylater", balance: 0, startBalance: 480, min: 80, startMin: 80, apr: 0, dueDay: 9, order: 7, paidOff: true, paidOffOn: `${month(-1)}-09`, balanceAsOf: `${month(-1)}-09`, balanceSource: "statement" });

  const bills = [["rent", "Maple Court rent", 1480, 1], ["phone", "Northstar Mobile", 92, 8], ["internet", "Brightline Internet", 65, 14], ["insurance", "Shoreline Insurance", 143, 19], ["electric", "Lantern Electric", 118, 27]]
    .map(([id, name, amount, dueDay], order) => ({ id, name, amount, dueDay, order }));

  // Everything due before yesterday is already paid this month, plus three months of history.
  const payments = [];
  for (let back = 0; back <= 3; back++)
    for (const d of debts) {
      if (back === 0 && (d.paidOff || d.dueDay >= day - 1)) continue;
      const amount = d.id === "easysplit" || back === 0 || random() < 0.6 ? d.min : r2(d.min + Math.round(between(10, 90)));
      payments.push({ id: `p${payments.length}`, debtId: d.id, debtName: d.name, date: `${month(-back)}-${pad(Math.min(d.dueDay, daysInMonth(-back)))}`, amount, applied: amount, note: amount > d.min ? "A little extra" : "", createdAt: "" });
    }
  const billpaid = { [ym]: { paid: Object.fromEntries(bills.filter((b) => b.dueDay < day - 1).map((b) => [b.id, `${ym}-${pad(b.dueDay)}`])) } };

  const categories = [["groceries", "Groceries", 520], ["gas", "Gas", 160], ["eating", "Eating out", 180], ["pets", "Pets", 70], ["medical", "Medical", 60], ["fun", "Fun", 90], ["shopping", "Shopping", 120]]
    .map(([id, name, monthly]) => ({ id, name, monthly }));
  const spending = [];
  for (let back = 0; back < 42; back++) {
    const date = new Date(today.getFullYear(), today.getMonth(), day - back);
    for (const { id, monthly } of categories) {
      if (random() > { groceries: 0.32, gas: 0.13, eating: 0.3 }[id] && !(back === 0 && id === "eating")) continue;
      if (!(id in { groceries: 1, gas: 1, eating: 1 }) && random() > 0.09) continue;
      const share = { groceries: 0.1, gas: 0.25, eating: 0.11 }[id] ?? 0.4;
      const names = stores[id];
      spending.push({ id: `s${spending.length}`, date: iso(date), amount: r2(monthly * share * between(0.6, 1.4)), category: id, note: names[Math.floor(random() * names.length)], createdAt: "" });
    }
  }

  // The payday before today, on a two-week cycle.
  const anchor = new Date(today.getFullYear(), today.getMonth(), day - 5);
  const settings = { checkA: 1910, checkB: 1645, paydayAnchor: iso(anchor), otherAmount: 420, otherDay: 10, sideAmount: 260, sideDay: 20, cushion: 400, overtimePerHour: 58, categories };

  const months = Array.from({ length: 60 }, (_, i) => ({ m: month(i), budget: 1350, baseCash: 640 }));
  const comfortTarget = 520;
  // The original plan, for comparison: a slightly smaller budget and nothing paid yet this month.
  const planned = project(debts, months.map((m) => ({ ...m, budget: 1230 })), { byDebt: {}, total: 0 }, comfortTarget, ym);
  const plan = { months, comfortTarget, startTotal: debts.reduce((s, d) => s + d.startBalance, 0), startLabel: "the start", planVersion: "$1,350 a month toward debt", baseline: { paylater: planned.paylater, abovewater: planned.abovewater, comfortable: planned.comfortable, debtfree: planned.debtfree } };

  return { debts, bills, payments, billpaid, spending, settings, plan };
}
