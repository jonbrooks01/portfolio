import { makeDemo } from "../../public/demos/debt-tracker/data.js";
import { project } from "../../public/demos/debt-tracker/projection.js";

const none = { byDebt: {}, total: 0 };
const months = Array.from({ length: 24 }, (_, i) => ({ m: `${2030 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`, budget: 100, baseCash: 0 }));
const debt = (id, balance, order, extra = {}) => ({ id, balance, order, min: 20, apr: 0, kind: "card", ...extra });

test("pays minimums first, then the top debt, and rolls the money forward", () => {
  const result = project([debt("a", 160, 0), debt("b", 240, 1)], months, none, 0, "2030-01");
  expect(result.series.map((s) => s.total)).toEqual([400, 300, 200, 100, 0]);
  expect(result.payoff).toEqual({ a: "2030-02", b: "2030-04" });
});

test("adds interest, including after a promotion ends", () => {
  const promo = project([debt("a", 1000, 0, { promoEnds: "2030-02", aprAfter: 0.12 })], months, none, 0, "2030-01");
  expect(promo.series[1].total).toBe(900);
  expect(promo.series[2].total).toBe(809);
});

test("an extra payment never costs more interest", () => {
  const debts = [debt("a", 1000, 0, { apr: 0.24 })];
  const base = project(debts, months, none, 0, "2030-01");
  const extra = project(debts, months, none, 0, "2030-01", { lump: { "2030-01": 300 } });
  expect(extra.interest).toBeLessThan(base.interest);
  expect(extra.debtfree < base.debtfree).toBe(true);
});

test.each(["2026-01-01", "2027-02-28", "2027-03-31", "2027-05-10", "2028-02-29", "2026-12-31"])("demo data works on %s", (date) => {
  const today = new Date(`${date}T12:00:00`);
  const demo = makeDemo(today);
  const result = project(demo.debts, demo.plan.months, none, demo.plan.comfortTarget, date.slice(0, 7));
  expect(result.debtfree).toBeTruthy();
  expect(demo.payments.every((p) => p.date <= date)).toBe(true);
  expect(demo.payments.every((p) => new Date(`${p.date}T00:00:00Z`).toISOString().startsWith(p.date))).toBe(true);
  expect(demo.spending.every((s) => s.date <= date && s.amount > 0)).toBe(true);
});
