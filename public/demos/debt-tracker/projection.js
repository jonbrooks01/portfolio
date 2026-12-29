const r2 = (n) => Math.round(n * 100) / 100;
const isPayLater = (d) => d.kind === "paylater";

// ---------- projection ----------
// Each month: interest accrues, every open debt gets its minimum, the rest of the month's
// debt budget goes to the first open debt in payoff order. Freed minimums roll forward.
// opts.delta: extra $ per month (can be negative); opts.lump: {ym: amount} one-time extras.
export function project(debts, months, paidThisMonth, comfortTarget, thisMonth, opts = {}) {
  const open = debts.filter(d => !d.paidOff && d.balance > 0.005).sort((a, b) => a.order - b.order).map(d => ({ ...d, bal: d.balance }));
  const res = { payoff: {}, comfortable: null, abovewater: null, paylater: null, debtfree: null, series: [], interest: 0 };
  const start = months.findIndex(m => m.m === thisMonth);
  if (start < 0) return res;
  if (!open.some(isPayLater)) res.paylater = "done";
  if (!open.length) res.debtfree = "done";
  const minsNow = open.reduce((s, d) => s + d.min, 0);
  if (minsNow <= comfortTarget) res.comfortable = "done";
  res.series.push({ m: "now", total: open.reduce((s, d) => s + d.bal, 0), mins: minsNow });
  for (let i = start; i < months.length && open.some(d => d.bal > 0.005); i++) {
    const m = months[i];
    let pool = m.budget + (opts.delta || 0) + ((opts.lump || {})[m.m] || 0);
    if (i === start) pool = Math.max(0, pool - paidThisMonth.total);
    pool = Math.max(0, pool);
    const live = open.filter(d => d.bal > 0.005);
    for (const d of live) {
      const rate = d.promoEnds && m.m >= d.promoEnds ? d.aprAfter : d.apr;
      const before = d.bal; d.bal = r2(d.bal * (1 + (rate || 0) / 12)); res.interest += d.bal - before;
    }
    for (const d of live) {
      let need = d.min;
      if (i === start) need = Math.max(0, d.min - (paidThisMonth.byDebt[d.id] || 0));
      const pay = Math.min(need, d.bal, pool);
      d.bal = r2(d.bal - pay); pool = r2(pool - pay);
    }
    for (const d of live) { if (pool <= 0) break; const pay = Math.min(pool, d.bal); d.bal = r2(d.bal - pay); pool = r2(pool - pay); }
    for (const d of live) if (d.bal <= 0.005 && !res.payoff[d.id]) res.payoff[d.id] = m.m;
    const minsLeft = open.filter(d => d.bal > 0.005).reduce((s, d) => s + d.min, 0);
    res.series.push({ m: m.m, total: open.reduce((s, d) => s + Math.max(0, d.bal), 0), mins: minsLeft });
    if (!res.comfortable && minsLeft <= comfortTarget) res.comfortable = m.m;
    if (!res.abovewater && m.baseCash - minsLeft > 0) res.abovewater = m.m;
    if (!res.paylater && open.filter(isPayLater).every(d => d.bal <= 0.005)) res.paylater = m.m;
    if (!res.debtfree && open.every(d => d.bal <= 0.005)) res.debtfree = m.m;
  }
  return res;
}
