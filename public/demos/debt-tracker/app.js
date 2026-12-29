import { importRules, makeDemo, people, sampleTransactions } from "./data.js";
import { project } from "./projection.js";
import { createStore } from "./store.js";

// The site's security policy blocks style attributes in HTML, so the templates
// use data-css and this applies it as each element appears.
const applyCss = root => { for (const el of root.querySelectorAll("[data-css]")) { el.style.cssText = el.dataset.css; el.removeAttribute("data-css"); } };
new MutationObserver(() => applyCss(document)).observe(document.body, { childList: true, subtree: true });

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = (n, cents) => (n < -0.004 ? "-" : "") + "$" + Math.abs(n).toLocaleString("en-US", {minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0});
const r2 = n => Math.round(n * 100) / 100;
const pad = n => String(n).padStart(2, "0");
const now = new Date();
const TODAY = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const THIS_YM = TODAY.slice(0, 7);
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const ymLabel = ym => ym ? `${MON[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}` : "—";
const ymDiff = (a, b) => (+a.slice(0, 4) - +b.slice(0, 4)) * 12 + (+a.slice(5, 7) - +b.slice(5, 7));
const ymAdd = (ym, n) => { let y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return `${y}-${pad(m + 1)}`; };
const isPayLater = d => d.kind === "paylater";
const D = s => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const S2 = dt => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
const addDays = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return S2(d); };
const daysIn = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
const dueDate = (ym, day) => `${ym}-${pad(Math.min(day, daysIn(ym)))}`;
const fmtDate = s => { if (!s) return "—"; const [y, m, d] = s.split("-"); return `${MON[+m - 1]} ${+d}, ${y}`; };
const fmtShort = s => { const [, m, d] = s.split("-"); return `${MON[+m - 1]} ${+d}`; };
const ord = n => (n % 10 === 1 && n !== 11) ? "st" : (n % 10 === 2 && n !== 12) ? "nd" : (n % 10 === 3 && n !== 13) ? "rd" : "th";
const weekStart = s => { const d = D(s); const w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); return S2(d); };



// ---------- state ----------
const S = { debts: [], payments: [], bills: [], billpaid: {}, spending: [], plan: null, settings: null, rules: {}, loaded: { debts: false } };
let store = null, tab = "month";
try { const t = sessionStorage.getItem("debt-demo-tab"); if (t) tab = t; } catch (e) {}
const W = { lumpAmt: 0, lumpYm: THIS_YM, otHours: 0, spendCut: 0 };
const DV = { q: "", filter: "all", sort: "order", open: null }, MV = { show: "all" };
let weekOf = weekStart(TODAY), payFilter = THIS_YM, paydaySel = null, paydayInputs = {};

const cats = () => S.settings?.categories || [];
const weeklyLimit = () => r2(cats().reduce((s, c) => s + (+c.monthly || 0), 0) * 12 / 52);
const catName = id => cats().find(c => c.id === id)?.name || "Other";
const sortedDebts = () => S.debts.slice().sort((a, b) => a.order - b.order);
function paidThisMonth() {
  const byDebt = {}; let total = 0;
  for (const p of S.payments) if ((p.date || "").startsWith(THIS_YM)) { byDebt[p.debtId] = r2((byDebt[p.debtId] || 0) + p.amount); total += p.amount; }
  return { byDebt, total: r2(total) };
}
function milestoneChip(v, base) {
  if (v === "done") return `<span class="chip good">Done</span>`;
  if (!v || !base) return "";
  const d = ymDiff(v, base);
  return d < 0 ? `<span class="chip good">${-d} mo ahead</span>` : d > 0 ? `<span class="chip warn">${d} mo behind</span>` : `<span class="chip info">On plan</span>`;
}
const MILES = [["paylater", "Pay-later plans paid off"], ["abovewater", "No overtime needed"], ["comfortable", "Comfortable"], ["debtfree", "Debt-free"]];
const whenLabel = v => v === "done" ? "Done" : v ? ymLabel(v) : "Not in view";

// ---------- render ----------
function render() {
  const debts = sortedDebts();
  const open = debts.filter(d => !d.paidOff && d.balance > 0.005);
  const total = open.reduce((s, d) => s + d.balance, 0);
  const mins = open.reduce((s, d) => s + d.min, 0);
  const target = S.plan?.comfortTarget ?? 520;
  const pm = paidThisMonth();
  if (S.loaded.debts) {
    $("#s-total").textContent = money(total);
    const start = S.plan?.startTotal;
    $("#s-down").textContent = start ? `Paid down since ${S.plan.startLabel}: ${money(Math.max(0, start - total))}` : "";
    $("#s-mins").textContent = money(mins);
    $("#s-comfort").textContent = mins <= target ? `Comfortable — at or under ${money(target)}` : `${money(mins - target)} above the ${money(target)} comfortable mark`;
    const initialMins = S.debts.reduce((s, d) => s + (d.startMin ?? d.min), 0);
    const pct = initialMins > target ? Math.min(100, Math.max(0, (initialMins - mins) / (initialMins - target) * 100)) : 100;
    $("#s-meter").style.width = pct.toFixed(1) + "%";
  }
  const wk = weekSpend(weekStart(TODAY)), lim = weeklyLimit();
  if (S.settings) {
    $("#s-week").textContent = money(wk);
    $("#s-weeksub").textContent = wk <= lim ? `${money(lim - wk)} left of ${money(lim)} this week` : `${money(wk - lim)} over the ${money(lim)} limit`;
    const m = $("#s-wmeter"); m.className = "meter" + (wk > lim ? " over" : wk > lim * .85 ? " near" : ""); m.firstElementChild.style.width = Math.min(100, lim ? wk / lim * 100 : 0).toFixed(1) + "%";
  }
  if (S.plan && S.loaded.debts) {
    S.proj = project(debts, S.plan.months, pm, target, THIS_YM);
    const base = S.plan.baseline || {};
    $("#miles").innerHTML = MILES.map(([k, lab]) => `<div class="mile"><span class="what">${esc(lab)}</span><span class="when num">${whenLabel(S.proj[k])}</span>${milestoneChip(S.proj[k], base[k])}</div>`).join("");
  }
  renderMonth(debts, pm); renderPayday(); renderSpend(); renderDebts(debts); renderWhatIf(debts, pm); renderPayments();
}

// ----- This month -----
function monthItems(ym, debts, pm, forMonth) {
  const items = [], current = ym === THIS_YM;
  for (const b of S.bills) {
    const paidOn = S.billpaid[ym]?.[b.id];
    items.push({ type: "bill", id: b.id, name: b.name, amount: b.amount, due: b.dueDay, date: dueDate(ym, b.dueDay), paid: paidOn ? b.amount : 0, done: !!paidOn, bill: b });
  }
  for (const d of debts) {
    const paid = current ? (pm.byDebt[d.id] || 0) : 0;
    if (d.paidOff && !(current && (paid || (d.paidOffOn || "").startsWith(ym)))) continue;
    const owe = d.paidOff ? 0 : Math.min(d.min, d.balance + paid);
    items.push({ type: "debt", id: d.id, name: d.name, amount: r2(Math.min(d.min, d.balance + paid)), due: d.dueDay, date: dueDate(ym, d.dueDay), paid, done: d.paidOff || paid >= owe - 0.005, debt: d });
  }
  return items.sort((a, b) => a.due - b.due || a.name.localeCompare(b.name));
}
function statusChip(it) {
  const day = now.getDate();
  if (it.done) return `<span class="chip good">${it.type === "debt" && it.debt.paidOff ? "Paid off" : "Paid"}</span>`;
  if (it.paid > 0) return `<span class="chip warn">${money(it.paid)} of ${money(it.amount)}</span>`;
  if (it.due < day) return `<span class="chip bad">Past due day</span>`;
  if (it.due - day <= 3) return `<span class="chip warn">Due soon</span>`;
  return `<span class="chip plain">Upcoming</span>`;
}
function renderMonth(debts, pm) {
  const el = $("#p-month");
  if (!S.loaded.debts) { el.innerHTML = `<div class="card"><div class="empty">Loading this month's bills and minimums…</div></div>`; return; }
  const items = monthItems(THIS_YM, debts, pm);
  const left = items.filter(i => !i.done).reduce((s, i) => s + Math.max(0, i.amount - i.paid), 0);
  const billsLeft = items.filter(i => !i.done && i.type === "bill").reduce((s, i) => s + i.amount - i.paid, 0);
  const second = items.filter(i => i.due >= 15).reduce((s, i) => s + i.amount, 0);
  const row = it => `<div class="row ${it.done ? "done" : ""}">
      <div class="day num">${it.due}<small>${MON[now.getMonth()]}</small></div>
      <div><div class="name">${esc(it.name)}</div><div class="meta">${it.type === "bill" ? "Bill" : "Minimum"} · ${money(it.amount, true)}${it.type === "bill" ? ` · <button class="btn link" data-act="editbill" data-id="${esc(it.id)}">Edit</button>` : ""}</div></div>
      <div class="right">${statusChip(it)}${it.type === "bill"
        ? `<button class="btn${it.done ? "" : " primary"}" data-act="bill" data-id="${esc(it.id)}">${it.done ? "Undo" : "Mark paid"}</button>`
        : (it.debt.paidOff ? "" : `<button class="btn${it.done ? "" : " primary"}" data-act="pay" data-id="${esc(it.id)}">Log payment</button>`)}</div>
    </div>`;
  const shown = MV.show === "todo" ? items.filter(i => !i.done) : items;
  const nDone = items.length - items.filter(i => !i.done).length;
  const h1 = shown.filter(i => i.due < 15), h2 = shown.filter(i => i.due >= 15);
  const unpaidDebts = items.filter(i => !i.done && i.type === "debt").length;
  el.innerHTML = `
    <div class="filters"><div class="seg" role="group" aria-label="Show"><button data-act="mshow" data-id="todo" aria-pressed="${MV.show === "todo"}">Still to pay (${items.length - nDone})</button><button data-act="mshow" data-id="all" aria-pressed="${MV.show === "all"}">Everything (${items.length})</button></div>
      ${unpaidDebts ? `<button class="btn primary" data-act="batch">Pay several at once</button>` : ""}</div>
    <div class="card">
      <div class="card-h"><h2>${MON[now.getMonth()]} ${now.getFullYear()}</h2>
        <div class="totals small"><div><span class="muted">Left to pay</span><b>${money(left)}</b></div><div><span class="muted">Bills</span><b>${money(billsLeft)}</b></div><div><span class="muted">Paid to debts</span><b>${money(pm.total)}</b></div></div></div>
      <div class="rows">
        ${h1.length ? `<div class="half">First half of the month</div>${h1.map(row).join("")}` : ""}
        ${h2.length ? `<div class="half">Second half of the month</div>${h2.map(row).join("")}` : ""}
        ${!shown.length ? `<div class="empty">Everything for ${MON[now.getMonth()]} is paid.</div>` : ""}
      </div>
      <div class="card-h" data-css="border-top:1px solid var(--line);border-bottom:0"><span class="note">Bills reset each month. Debts come from the Debts tab.</span><button class="btn" data-act="addbill">Add a bill</button></div>
    </div>
    <p class="note">The second half's bills and minimums total ${money(second)}. The Payday tab works out what to set aside for them.</p>`;
}

// ----- Payday planner -----
function paydays() {
  const a = S.settings?.paydayAnchor || TODAY;
  let p = a; while (p > TODAY) p = addDays(p, -14); while (addDays(p, 14) <= TODAY) p = addDays(p, 14);
  return [addDays(p, -14), p, addDays(p, 14), addDays(p, 28)];
}
function windowItems(from, to, debts, pm) {
  // bills and minimums due in [from, to), plus anything earlier this month still unpaid
  const out = [];
  let ym = from.slice(0, 7);
  const months = [ym]; while (ym < to.slice(0, 7)) { ym = ymAdd(ym, 1); months.push(ym); }
  for (const m of months) for (const it of monthItems(m, debts, pm)) {
    if (it.done) continue;
    const overdue = m === THIS_YM && it.date < from && from <= addDays(TODAY, 1);
    if ((it.date >= from && it.date < to) || overdue) out.push({ ...it, overdue, owe: r2(Math.max(0, it.amount - it.paid)) });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
function incomeIn(from, to, checks) {
  const st = S.settings || {}, inc = [];
  inc.push({ name: `Paychecks (${people.join(" + ")})`, amt: checks });
  let ym = from.slice(0, 7);
  for (let k = 0; k < 3; k++, ym = ymAdd(ym, 1)) {
    const other = dueDate(ym, st.otherDay || 10), side = dueDate(ym, st.sideDay || 20);
    if (other >= from && other < to) inc.push({ name: `Freelance income (~${fmtShort(other)})`, amt: +st.otherAmount || 0 });
    if (side >= from && side < to) inc.push({ name: `Weekend job (~${fmtShort(side)})`, amt: +st.sideAmount || 0 });
  }
  return inc;
}
function renderPayday() {
  const el = $("#p-payday");
  if (!S.loaded.debts || !S.settings) { el.innerHTML = `<div class="card"><div class="empty">Loading…</div></div>`; return; }
  const st = S.settings, debts = sortedDebts(), pm = paidThisMonth();
  const pds = paydays();
  if (!paydaySel || !pds.includes(paydaySel)) paydaySel = pds[1];
  const P = paydaySel, N = addDays(P, 14), N2 = addDays(P, 28);
  const inp = paydayInputs[P] || (paydayInputs[P] = { a: st.checkA, b: st.checkB, bal: 0 });
  const checks = (+inp.a || 0) + (+inp.b || 0);
  // Money the earlier payday(s) were told to move to the Bills account for this window
  let carry = 0;
  for (let w = pds[1]; w < P; w = addDays(w, 14)) {
    const wn = addDays(w, 14), wn2 = addDays(w, 28);
    const nxtIn = incomeIn(wn, wn2, (+(paydayInputs[wn]?.a ?? st.checkA) || 0) + (+(paydayInputs[wn]?.b ?? st.checkB) || 0)).reduce((s, x) => s + x.amt, 0);
    const nxtOut = windowItems(wn, wn2, debts, pm).filter(x => !x.overdue).reduce((s, x) => s + x.owe, 0);
    carry = Math.max(0, r2(nxtOut + weeklyLimit() * 2 - nxtIn));
  }
  const inNow = incomeIn(P, N, checks);
  if (carry > 0) inNow.push({ name: `From the Bills account (set aside ${fmtShort(addDays(P, -14))})`, amt: carry });
  const inNowT = inNow.reduce((s, x) => s + x.amt, 0) + (+inp.bal || 0);
  const outNow = windowItems(P, N, debts, pm); const outNowT = outNow.reduce((s, x) => s + x.owe, 0);
  const spendNow = r2(weeklyLimit() * 2);
  const inNext = incomeIn(N, N2, (+st.checkA || 0) + (+st.checkB || 0)); const inNextT = inNext.reduce((s, x) => s + x.amt, 0);
  const outNext = windowItems(N, N2, debts, pm).filter(x => !x.overdue); const outNextT = outNext.reduce((s, x) => s + x.owe, 0);
  const shortNext = Math.max(0, r2(outNextT + spendNow - inNextT));
  const left = r2(inNowT - outNowT - spendNow - shortNext);
  const cushion = +st.cushion || 0;
  const extra = r2(left - cushion);
  const res = left < 0
    ? `<div class="result bad"><span class="small">Short this payday</span><span class="big">${money(-left)}</span><span class="small">Move the latest-due items below to the next payday if their due dates allow, or call the lender to move the due date.</span></div>`
    : extra > 0
      ? `<div class="result good"><span class="small">Safe to put toward debt after these bills clear</span><span class="big">${money(extra)}</span><span class="small">Keeps a ${money(cushion)} cushion. Put it on <b>${esc(debts.find(d => !d.paidOff)?.name || "the top debt")}</b>.</span></div>`
      : `<div class="result warn"><span class="small">Covered, but the cushion is thin</span><span class="big">${money(left)} left</span><span class="small">That's under your ${money(cushion)} cushion. No extra payments this time.</span></div>`;
  const itemRow = x => `<div class="row"><div class="day num">${+x.date.slice(8)}<small>${MON[+x.date.slice(5, 7) - 1]}</small></div>
      <div><div class="name">${esc(x.name)}</div><div class="meta">${x.type === "bill" ? "Bill" : "Minimum"}${x.overdue ? ` · <span class="chip bad">Past due</span>` : ""}</div></div>
      <div class="right"><span class="amt num">${money(x.owe, true)}</span></div></div>`;
  el.innerHTML = `
    <div class="card"><div class="card-h"><h2>Payday planner</h2>
      <select class="btn" id="pd-sel" aria-label="Payday">${pds.slice(1).map((p, i) => `<option value="${p}" ${p === P ? "selected" : ""}>${["This payday", "Next payday", "Payday after"][i]} · ${fmtShort(p)}</option>`).join("")}</select></div>
      <div class="card-b">
        <p class="note">Covers bills and minimums due ${fmtShort(P)} – ${fmtShort(addDays(N, -1))}, two weeks of spending, and money set aside if the next two weeks come up short.</p>
        <div class="grid2">
          <div class="field"><label for="pd-a">${people[0]}'s check</label><input id="pd-a" type="number" inputmode="decimal" step="0.01" value="${inp.a}"></div>
          <div class="field"><label for="pd-b">${people[1]}'s check</label><input id="pd-b" type="number" inputmode="decimal" step="0.01" value="${inp.b}"></div>
          <div class="field"><label for="pd-bal">Already in checking</label><input id="pd-bal" type="number" inputmode="decimal" step="0.01" value="${inp.bal}"></div>
        </div>
        ${res}
        <div class="ledger num">
          ${inNow.map(x => `<div><span>${esc(x.name)}</span><span>${money(x.amt)}</span></div>`).join("")}
          ${+inp.bal ? `<div><span>Already in checking</span><span>${money(+inp.bal)}</span></div>` : ""}
          <div><span>Bills &amp; minimums due before ${fmtShort(N)} (${outNow.length})</span><span>-${money(outNowT)}</span></div>
          <div><span>Everyday spending (2 weeks)</span><span>-${money(spendNow)}</span></div>
          <div><span>Move to the Bills account for ${fmtShort(N)} – ${fmtShort(addDays(N2, -1))}</span><span>-${money(shortNext)}</span></div>
          <div class="tot"><span>Left over</span><span>${money(left)}</span></div>
        </div>
        ${shortNext > 0 ? `<p class="note">The following two weeks bring in about ${money(inNextT)} but have ${money(outNextT)} of bills and minimums plus spending, so ${money(shortNext)} has to come from this paycheck.</p>` : ""}
      </div></div>
    <div class="card"><div class="card-h"><h2>Due before ${fmtShort(N)}</h2><span class="muted small num">${money(outNowT)}</span></div>
      <div class="rows">${outNow.length ? outNow.map(itemRow).join("") : `<div class="empty">Nothing unpaid is due in this window.</div>`}</div></div>`;
}

// ----- Paste importer -----
const IMP = { text: "", rows: null, busy: false };
// Reads lines such as "11/17/2026  Green Basket  -54.12".
function parseTransactions(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s+(.+?)\s+(-?)\$?([\d,]+\.\d{2})$/);
    if (!m) continue;
    const y = m[3] ? (m[3].length === 2 ? "20" + m[3] : m[3]) : TODAY.slice(0, 4);
    out.push({ date: `${y}-${pad(+m[1])}-${pad(+m[2])}`, name: m[4], amount: r2(parseFloat(m[6].replace(/,/g, ""))), debit: m[5] === "-" });
  }
  return out;
}
const merchantKey = n => n.toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean).slice(0, 3).join(" ");
function classify(t) {
  if (!t.debit) return { v: "x", why: "Money in" };
  const learned = (S.rules || {})[merchantKey(t.name)];
  if (learned) return { v: learned, why: "Your rule" };
  const known = importRules.find(([name]) => t.name.toLowerCase().includes(name));
  if (known) return { v: known[1], why: { b: "Bill", d: "Debt payment", s: "Spending" }[known[1][0]] };
  return matchByAmount(t) || { v: "s:shopping", why: "Not recognized", check: true };
}
// Already in the tracker? Same amount within 3 days (pending items post a day or two later); each saved entry matches one line only.
const dayGap = (a, b) => Math.abs(D(a) - D(b)) / 864e5;
// Find an unpaid minimum or bill this month with the same amount (within $1), due within ~10 days of the payment.
function matchByAmount(t) {
  const ym = t.date.slice(0, 7), pm = paidThisMonth(), cands = [];
  for (const b of S.bills) if (!S.billpaid[ym]?.[b.id]) cands.push({ v: "b:" + b.id, amt: b.amount, due: dueDate(ym, b.dueDay), name: b.name });
  for (const d of S.debts) if (!d.paidOff) { const owe = r2(d.min - (ym === THIS_YM ? (pm.byDebt[d.id] || 0) : 0)); for (const a of new Set([d.min, owe])) if (a > 0) cands.push({ v: "d:" + d.id, amt: a, due: dueDate(ym, d.dueDay), name: d.name }); }
  const hits = cands.filter(x => Math.abs(x.amt - t.amount) <= 1).map(x => ({ ...x, gap: Math.min(dayGap(x.due, t.date), 31 - dayGap(x.due, t.date)) })).sort((a, b) => Math.abs(a.amt - t.amount) - Math.abs(b.amt - t.amount) || a.gap - b.gap);
  if (!hits.length || hits[0].gap > 12) return null;
  return { v: hits[0].v, why: `Matched by amount to ${hits[0].name}`, check: true };
}
function isDup(t, v, used = new Set()) {
  const find = (list, pre) => { const m = list.filter(x => !used.has(pre + x.id) && Math.abs(x.amount - t.amount) < 0.005 && dayGap(x.date, t.date) <= 3).sort((a, b) => dayGap(a.date, t.date) - dayGap(b.date, t.date))[0]; if (m) used.add(pre + m.id); return !!m; };
  if (v.startsWith("s:")) return find(S.spending, "s");
  if (v.startsWith("d:")) return find(S.payments, "p");
  if (v.startsWith("b:")) return !!S.billpaid[t.date.slice(0, 7)]?.[v.slice(2)];
  return false;
}
function readPaste() {
  const txs = parseTransactions(IMP.text);
  if (!txs.length) { toast("No transactions found. Use one line each, like 11/17/2026  Green Basket  -54.12"); return; }
  const used = new Set();
  IMP.rows = txs.map((t, i) => { const c = classify(t); const dup = isDup(t, c.v, used); return { ...t, i, auto: c.v, v: c.v, why: c.why, check: !!c.check, dup, on: !dup && c.v !== "x" }; });
  renderSpend();
}
function targetOptions(v) {
  const o = [`<optgroup label="Spending">${cats().map(c => `<option value="s:${esc(c.id)}" ${v === "s:" + c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</optgroup>`,
    `<optgroup label="Debt payment">${sortedDebts().filter(d => !d.paidOff || v === "d:" + d.id).map(d => `<option value="d:${esc(d.id)}" ${v === "d:" + d.id ? "selected" : ""}>${esc(d.name)}</option>`).join("")}</optgroup>`,
    `<optgroup label="Bill paid">${S.bills.map(b => `<option value="b:${esc(b.id)}" ${v === "b:" + b.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</optgroup>`,
    `<option value="x" ${v === "x" ? "selected" : ""}>Skip — don't save</option>`];
  return o.join("");
}
function coverage(rows) {
  // What each debt/bill line covers this month, applied oldest first.
  const pm = paidThisMonth(), tally = {}, out = {};
  for (const r of rows.filter(r => r.on).sort((a, b) => a.date.localeCompare(b.date))) {
    const ym = r.date.slice(0, 7);
    if (r.v.startsWith("d:")) {
      const d = S.debts.find(x => x.id === r.v.slice(2)); if (!d) continue;
      const before = (ym === THIS_YM ? (pm.byDebt[d.id] || 0) : 0) + (tally[d.id] || 0);
      const left = r2(Math.max(0, d.min - before));
      tally[d.id] = r2((tally[d.id] || 0) + r.amount);
      out[r.i] = left <= 0.005 ? { cls: "info", txt: `${MON[+ym.slice(5) - 1]} minimum already covered · counts as extra` }
        : r.amount >= left - 0.005 ? { cls: "good", txt: `Covers the ${money(d.min, true)} minimum due ${fmtShort(dueDate(ym, d.dueDay))}${r.amount - left > 1 ? ` + ${money(r.amount - left, true)} extra` : ""}` }
        : { cls: "warn", txt: `Covers ${money(r.amount, true)} of ${money(left, true)} still due ${fmtShort(dueDate(ym, d.dueDay))}` };
    } else if (r.v.startsWith("b:")) {
      const b = S.bills.find(x => x.id === r.v.slice(2)); if (!b) continue;
      const diff = r2(r.amount - b.amount);
      out[r.i] = S.billpaid[ym]?.[b.id] ? { cls: "info", txt: `${b.name} already marked paid for ${MON[+ym.slice(5) - 1]}` }
        : { cls: Math.abs(diff) <= 1 ? "good" : "warn", txt: `Marks ${b.name} paid (due ${fmtShort(dueDate(ym, b.dueDay))})${Math.abs(diff) > 1 ? ` · ${money(Math.abs(diff), true)} ${diff > 0 ? "more" : "less"} than usual` : ""}` };
    }
  }
  return out;
}
function importCard() {
  const rows = IMP.rows;
  if (!rows) return `<div class="card"><div class="card-h"><h2>Import from your bank</h2><span class="muted small">Sorts each line into spending, debt payments or bills</span></div>
    <div class="card-b"><div class="field"><label for="imp-text">Paste transactions, one per line</label>
      <textarea id="imp-text" rows="6" data-css="font:500 .9rem var(--body);padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);width:100%;resize:vertical" placeholder="11/17/2026  Green Basket  -54.12">${esc(IMP.text)}</textarea></div>
      <div class="acts"><button class="btn" data-act="impsample">Use sample transactions</button><button class="btn primary" data-act="impread">Read transactions</button><span class="note">Nothing is saved until you review the list and tap Import.</span></div></div></div>`;
  const on = rows.filter(r => r.on);
  const cov = coverage(rows);
  const nMins = Object.values(cov).filter(c => c.cls === "good" && c.txt.startsWith("Covers")).length, nBills = Object.values(cov).filter(c => c.txt.startsWith("Marks")).length;
  const sum = pre => on.filter(r => r.v.startsWith(pre)).reduce((s, r) => s + r.amount, 0);
  const cnt = pre => on.filter(r => r.v.startsWith(pre)).length;
  const dups = rows.filter(r => r.dup).length;
  return `<div class="card"><div class="card-h"><h2>Review ${rows.length} transactions</h2><div class="acts"><button class="btn" data-act="impcancel">Start over</button><button class="btn primary" data-act="impgo" ${on.length && !IMP.busy ? "" : "disabled"}>${IMP.busy ? "Importing…" : `Import ${on.length}`}</button></div></div>
    <div class="card-b">
      <div class="totals small num"><div><span class="muted">Spending (${cnt("s:")})</span><b>${money(sum("s:"), true)}</b></div><div><span class="muted">Debt payments (${cnt("d:")})</span><b>${money(sum("d:"), true)}</b></div><div><span class="muted">Bills (${cnt("b:")})</span><b>${money(sum("b:"), true)}</b></div></div>
      ${nMins || nBills ? `<p class="note"><b>This import covers ${nMins} minimum${nMins === 1 ? "" : "s"} and ${nBills} bill${nBills === 1 ? "" : "s"}.</b> Each line below says what it pays.</p>` : ""}
      ${dups ? `<p class="note">Already in the tracker, so left unticked: ${dups}.</p>` : ""}
      <p class="note">Change any line's category and the tracker remembers it for that store next time.</p>
    </div>
    <div class="rows">${rows.map(r => `<div class="row" data-css="grid-template-columns:28px minmax(0,1fr) auto">
      <input type="checkbox" id="imp-on-${r.i}" data-imp="${r.i}" aria-label="Include" ${r.on ? "checked" : ""} data-css="width:18px;height:18px">
      <div><div class="name">${esc(r.name)}</div><div class="meta">${fmtShort(r.date)} · ${esc(r.why)}${r.dup ? ` <span class="chip plain">Already logged</span>` : ""}${r.check ? ` <span class="chip warn">Check</span>` : ""}${!r.debit ? ` <span class="chip info">Money in</span>` : ""}</div>
        ${cov[r.i] ? `<div data-css="margin-top:4px"><span class="chip ${cov[r.i].cls}" data-css="white-space:normal">${esc(cov[r.i].txt)}</span></div>` : ""}
        <select class="btn" id="imp-v-${r.i}" data-impv="${r.i}" aria-label="Category for ${esc(r.name)}" data-css="margin-top:6px;max-width:100%">${targetOptions(r.v)}</select></div>
      <div class="right"><span class="amt num">${r.debit ? "" : "+"}${money(r.amount, true)}</span></div></div>`).join("")}</div></div>`;
}
async function runImport() {
  if (IMP.busy) return;
  IMP.busy = true; renderSpend();
  const rows = IMP.rows.filter(r => r.on);
  let ns = 0, np = 0, nb = 0;
  try {
    for (const r of rows.filter(r => r.v.startsWith("s:"))) {
      await store.add("spending", { date: r.date, amount: r.amount, category: r.v.slice(2), note: r.name.slice(0, 60), createdAt: new Date().toISOString(), source: "paste" }); ns++;
    }
    const applied = {};
    for (const r of rows.filter(r => r.v.startsWith("d:"))) {
      const d = S.debts.find(x => x.id === r.v.slice(2)); if (!d) continue;
      const left = r2(d.balance - (applied[d.id] || 0)), ap = r2(Math.min(r.amount, Math.max(0, left)));
      applied[d.id] = r2((applied[d.id] || 0) + ap);
      await store.add("payments", { debtId: d.id, debtName: d.name, date: r.date, amount: r.amount, applied: ap, note: "Imported", createdAt: new Date().toISOString() }); np++;
    }
    for (const [id, ap] of Object.entries(applied)) {
      const d = S.debts.find(x => x.id === id), nb2 = r2(d.balance - ap);
      const last = rows.filter(r => r.v === "d:" + id).map(r => r.date).sort().at(-1);
      await store.update("debts", id, nb2 <= 0.005 ? { balance: 0, paidOff: true, paidOffOn: last } : { balance: nb2 });
    }
    const byMonth = {};
    for (const r of rows.filter(r => r.v.startsWith("b:"))) { (byMonth[r.date.slice(0, 7)] ||= {})[r.v.slice(2)] = r.date; nb++; }
    for (const [ym, paid] of Object.entries(byMonth)) await store.setBillsPaid(ym, { ...(S.billpaid[ym] || {}), ...paid });
    const learned = {};
    for (const r of IMP.rows) if (r.v !== r.auto && r.debit) { const k = merchantKey(r.name); if (k) learned[k] = r.v; }
    if (Object.keys(learned).length) await store.patch("rules", learned);
    IMP.rows = null; IMP.text = "";
    toast(`Saved ${ns} ${ns === 1 ? "purchase" : "purchases"}, ${np} ${np === 1 ? "payment" : "payments"}, ${nb} ${nb === 1 ? "bill" : "bills"}`);
  } catch (x) { toast((x && x.message) || "Import stopped partway. Paste again; saved lines show as already logged."); IMP.rows = null; }
  IMP.busy = false; renderSpend();
}

// ----- Spending -----
function weekSpend(ws) { const we = addDays(ws, 7); return r2(S.spending.filter(x => x.date >= ws && x.date < we).reduce((s, x) => s + x.amount, 0)); }
function renderSpend() {
  const el = $("#p-spend");
  if (!S.settings) { el.innerHTML = `<div class="card"><div class="empty">Loading…</div></div>`; return; }
  const ws = weekOf, we = addDays(ws, 7), lim = weeklyLimit();
  const wk = S.spending.filter(x => x.date >= ws && x.date < we).sort((a, b) => (b.date + (b.createdAt || "")).localeCompare(a.date + (a.createdAt || "")));
  const wkT = wk.reduce((s, x) => s + x.amount, 0);
  const ym = ws <= TODAY && TODAY < we ? THIS_YM : ws.slice(0, 7);
  const mo = S.spending.filter(x => x.date.startsWith(ym)); const moT = mo.reduce((s, x) => s + x.amount, 0);
  const moTarget = cats().reduce((s, c) => s + (+c.monthly || 0), 0);
  const isThis = ws === weekStart(TODAY);
  const daysLeft = isThis ? 7 - ((D(TODAY).getUTCDay() + 6) % 7) : 0;
  const by = (list, id) => list.filter(x => x.category === id).reduce((s, x) => s + x.amount, 0);
  const bar = (v, t) => `<div class="bar ${v > t ? "over" : v > t * .85 ? "near" : ""}"><span data-css="width:${Math.min(100, t ? v / t * 100 : (v ? 100 : 0)).toFixed(1)}%"></span></div>`;
  const catRows = cats().map(c => ({ c, w: by(wk, c.id), m: by(mo, c.id), wt: c.monthly * 12 / 52 })).filter(x => x.w || x.m || x.c.monthly);
  const ta = document.activeElement?.id === "imp-text";
  el.innerHTML = importCard() + `
    <div class="card"><div class="card-h"><h2>Add spending</h2></div>
      <form class="card-b" id="sp-form" novalidate>
        <div class="quick">
          <div class="field"><label for="sp-amt">Amount</label><input id="sp-amt" name="amount" type="number" inputmode="decimal" step="0.01" min="0.01" placeholder="0.00"></div>
          <div class="field"><label for="sp-cat">Category</label><select id="sp-cat" name="category">${cats().map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select></div>
          <div class="field"><label for="sp-note">Where / what</label><input id="sp-note" name="note" type="text" maxlength="60" placeholder="e.g. Green Basket"></div>
          <button class="btn primary" type="submit" data-css="height:44px">Add</button>
        </div>
        <div class="field" data-css="max-width:180px"><label for="sp-date">Date</label><input id="sp-date" name="date" type="date" value="${TODAY}"></div>
      </form></div>
    <div class="card"><div class="card-h">
        <div class="acts"><button class="icon" data-act="wkprev" aria-label="Previous week">‹</button><h2>Week of ${fmtShort(ws)}</h2><button class="icon" data-act="wknext" aria-label="Next week" ${isThis ? "disabled" : ""}>›</button></div>
        <div class="totals small"><div><span class="muted">Spent</span><b>${money(wkT)}</b></div><div><span class="muted">${wkT <= lim ? "Left" : "Over"}</span><b>${money(Math.abs(lim - wkT))}</b></div>${isThis ? `<div><span class="muted">Per day left</span><b>${money(Math.max(0, lim - wkT) / Math.max(1, daysLeft))}</b></div>` : ""}</div></div>
      <div class="card-b">
        <div class="meter ${wkT > lim ? "over" : wkT > lim * .85 ? "near" : ""}"><span data-css="width:${Math.min(100, lim ? wkT / lim * 100 : 0).toFixed(1)}%"></span></div>
        <div class="compare num"><span class="h">Category</span><span class="h">This week</span><span class="h">${MON[+ym.slice(5) - 1]} so far</span>
          ${catRows.map(x => `<span>${esc(x.c.name)}</span><span>${money(x.w)} <span class="muted small">/ ${money(x.wt)}</span>${bar(x.w, x.wt)}</span><span>${money(x.m)} <span class="muted small">/ ${money(x.c.monthly)}</span>${bar(x.m, x.c.monthly)}</span>`).join("")}
          <b>Total</b><b>${money(wkT)} <span class="muted small">/ ${money(lim)}</span></b><b>${money(moT)} <span class="muted small">/ ${money(moTarget)}</span></b>
        </div>
      </div></div>
    <div class="card"><div class="card-h"><h2>Entries this week</h2><button class="btn" data-act="settings">Change targets</button></div>
      <div class="rows">${wk.length ? wk.map(x => `<div class="row"><div class="day num">${+x.date.slice(8)}<small>${MON[+x.date.slice(5, 7) - 1]}</small></div>
        <div><div class="name">${esc(x.note || catName(x.category))}</div><div class="meta">${esc(catName(x.category))}</div></div>
        <div class="right"><span class="amt num">${money(x.amount, true)}</span><button class="btn danger" data-act="delspend" data-id="${esc(x.id)}">Delete</button></div></div>`).join("") : `<div class="empty">Nothing logged this week yet. Add each purchase above, or a daily total.</div>`}</div></div>`;
  if (ta) { const t = $("#imp-text"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }
}

// ----- Debts -----
function renderDebts(debts) {
  const el = $("#p-debts");
  if (!S.loaded.debts) { el.innerHTML = `<div class="card"><div class="empty">Loading debts…</div></div>`; return; }
  if (!debts.length) { el.innerHTML = `<div class="card"><div class="empty">No debts saved yet.</div><div class="card-b"><button class="btn primary" data-act="adddebt">Add a debt</button></div></div>`; return; }
  const focusQ = document.activeElement?.id === "dv-q";
  const open = debts.filter(d => !d.paidOff), done = debts.filter(d => d.paidOff);
  const pr = S.proj || { payoff: {}, series: [] };
  const pos = Object.fromEntries(open.map((d, i) => [d.id, i + 1]));
  const pm = paidThisMonth();
  const q = DV.q.trim().toLowerCase();
  let list = open.filter(d => (!q || d.name.toLowerCase().includes(q)) &&
    (DV.filter === "all" || (DV.filter === "est" ? d.balanceSource === "estimate" : d.kind === DV.filter)));
  const sorters = { order: (a, b) => a.order - b.order, balance: (a, b) => b.balance - a.balance, due: (a, b) => a.dueDay - b.dueDay, rate: (a, b) => b.apr - a.apr };
  list.sort(sorters[DV.sort] || sorters.order);
  const totalShown = list.reduce((s, d) => s + d.balance, 0);
  const counts = { all: open.length, paylater: open.filter(d => d.kind === "paylater").length, card: open.filter(d => d.kind === "card").length, loan: open.filter(d => d.kind === "loan").length, est: open.filter(d => d.balanceSource === "estimate").length };
  const item = d => {
    const exp = DV.open === d.id, po = pr.payoff[d.id];
    const rate = (d.promoEnds && THIS_YM >= d.promoEnds ? d.aprAfter : d.apr) * 100;
    const paid = pm.byDebt[d.id] || 0;
    const monthChip = paid >= d.min - 0.005 ? `<span class="chip good">Paid this month</span>` : paid > 0 ? `<span class="chip warn">${money(paid)} of ${money(d.min)}</span>` : "";
    const prog = d.startBalance > 0 ? Math.min(100, Math.max(0, (1 - d.balance / d.startBalance) * 100)) : 0;
    return `<button class="drow" data-act="dtoggle" data-id="${esc(d.id)}" aria-expanded="${exp}">
        <span class="rank num">${pos[d.id]}</span>
        <span data-css="min-width:0"><span class="name" data-css="display:block">${esc(d.name)}</span><span class="sub num">Min ${money(d.min)} · due ${d.dueDay}${ord(d.dueDay)} · paid off ${po ? ymLabel(po) : "later"}</span></span>
        <span class="amt num">${money(d.balance)}</span><span class="chev" aria-hidden="true">›</span></button>
      ${exp ? `<div class="dmore">
        <div class="bar" aria-hidden="true"><span data-css="width:${prog.toFixed(1)}%"></span></div>
        <div class="facts num"><span>Balance ${money(d.balance, true)}</span><span>Min ${money(d.min, true)}</span><span>${rate.toFixed(2)}% APR</span><span>Balance as of ${esc(fmtDate(d.balanceAsOf))}</span></div>
        <div>${monthChip} ${d.balanceSource === "estimate" ? `<span class="chip warn">Estimate — confirm balance</span>` : ""} ${d.promoEnds && THIS_YM < d.promoEnds ? `<span class="chip info">${(d.apr * 100).toFixed(2)}% until ${ymLabel(d.promoEnds)}</span>` : ""}</div>
        <div class="acts"><button class="btn primary" data-act="pay" data-id="${esc(d.id)}">Log payment</button><button class="btn" data-act="bal" data-id="${esc(d.id)}">Update balance</button><button class="btn" data-act="editdebt" data-id="${esc(d.id)}">Edit</button>
          ${DV.sort === "order" && !q && DV.filter === "all" ? `<span data-css="flex:1"></span><button class="icon" data-act="up" data-id="${esc(d.id)}" aria-label="Move up in payoff order" ${pos[d.id] === 1 ? "disabled" : ""}>↑</button><button class="icon" data-act="down" data-id="${esc(d.id)}" aria-label="Move down in payoff order" ${pos[d.id] === open.length ? "disabled" : ""}>↓</button>` : ""}</div>
      </div>` : ""}`;
  };
  const nxt = open[0];
  el.innerHTML = `
    ${nxt ? `<div class="card"><div class="next"><div><div class="muted small">Pay extra here next</div><div class="big">${esc(nxt.name)}</div><div class="small muted num">${money(nxt.balance, true)} left · frees ${money(nxt.min, true)}/mo when gone</div></div>
      <button class="btn primary" data-act="pay" data-id="${esc(nxt.id)}">Log payment</button></div></div>` : ""}
    <div class="card">
      <div class="card-b" data-css="gap:10px">
        <div class="filters"><input class="search" id="dv-q" type="search" placeholder="Search debts" value="${esc(DV.q)}" aria-label="Search debts">
          <select class="btn" id="dv-sort" aria-label="Sort">${[["order", "Payoff order"], ["balance", "Biggest balance"], ["due", "Due date"], ["rate", "Highest rate"]].map(([k, l]) => `<option value="${k}" ${DV.sort === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="filters">${[["all", "All"], ["paylater", "Pay-later"], ["card", "Cards"], ["loan", "Loans"], ["est", "Needs real balance"]].filter(([k]) => k === "all" || counts[k]).map(([k, l]) => `<button class="chip ${DV.filter === k ? "info" : "plain"}" data-css="border:0;cursor:pointer;padding:5px 10px" data-act="dfilter" data-id="${k}" aria-pressed="${DV.filter === k}">${l} ${counts[k]}</button>`).join("")}</div>
      </div>
      <div class="card-h" data-css="border-top:1px solid var(--line)"><span class="muted small">${list.length} shown · ${money(totalShown)} · tap a debt for details</span><button class="btn" data-act="adddebt">Add a debt</button></div>
      <div class="rows">${list.length ? list.map(item).join("") : `<div class="empty">No debts match.</div>`}</div>
    </div>
    ${pr.series.length > 1 ? `<details class="card"><summary>Projected balance chart</summary><div class="card-b">${lineChart([{ pts: pr.series.map(s => s.total), cls: "l1", area: true }], pr.series, { fmt: v => "$" + Math.round(v / 1000) + "k" })}</div></details>` : ""}
    ${done.length ? `<details class="card"><summary>Paid off (${done.length})</summary><div class="rows">${done.map(d => `<div class="row done"><div class="day">✓</div><div><div class="name">${esc(d.name)}</div><div class="meta">Paid off ${esc(fmtDate(d.paidOffOn))}</div></div><div class="right"><button class="btn" data-act="bal" data-id="${esc(d.id)}">Reopen</button></div></div>`).join("")}</div></details>` : ""}`;
  if (focusQ) { const t = $("#dv-q"); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
}

// ----- Chart -----
function lineChart(lines, series, o = {}) {
  const w = 640, h = 220, L = 52, R = 12, T = 12, B = 28;
  const n = Math.max(...lines.map(l => l.pts.length));
  const all = lines.flatMap(l => l.pts).concat(o.ref != null ? [o.ref] : []);
  const max = Math.max(1, ...all) * 1.05;
  const x = i => L + (n > 1 ? i / (n - 1) : 0) * (w - L - R), y = v => T + (1 - v / max) * (h - T - B);
  const ticks = 4, grid = [];
  for (let k = 0; k <= ticks; k++) { const v = max / ticks * k; grid.push(`<line class="grid" x1="${L}" x2="${w - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${o.fmt ? o.fmt(v) : Math.round(v)}</text>`); }
  const lab = [];
  series.forEach((s, i) => { if (s.m !== "now" && s.m.endsWith("-01")) lab.push(`<text x="${x(i)}" y="${h - 8}" text-anchor="middle">${s.m.slice(0, 4)}</text><line class="grid" x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${h - B}" opacity=".5"/>`); });
  if (series[0]) lab.push(`<text x="${x(0)}" y="${h - 8}" text-anchor="start">Now</text>`);
  const paths = lines.map(l => {
    const d = l.pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
    const area = l.area ? `<path class="area" d="${d}L${x(l.pts.length - 1).toFixed(1)},${y(0)}L${x(0)},${y(0)}Z"/>` : "";
    return area + `<path class="${l.cls}" d="${d}"/>`;
  }).join("");
  const ref = o.ref != null ? `<line class="ref" x1="${L}" x2="${w - R}" y1="${y(o.ref)}" y2="${y(o.ref)}"/><text x="${w - R}" y="${y(o.ref) - 5}" text-anchor="end">${esc(o.refLabel || "")}</text>` : "";
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.label || "Projection chart")}">${grid.join("")}${lab.join("")}${paths}${ref}</svg>`;
}

// ----- What-if -----
function renderWhatIf(debts, pm) {
  const el = $("#p-whatif");
  if (!S.plan || !S.loaded.debts) { el.innerHTML = `<div class="card"><div class="empty">Loading…</div></div>`; return; }
  const target = S.plan.comfortTarget ?? 520;
  const perHour = S.settings?.overtimePerHour || 58;
  const delta = r2(W.otHours * perHour + (+W.spendCut || 0));
  const lump = (+W.lumpAmt || 0) ? { [W.lumpYm]: +W.lumpAmt } : {};
  const base = S.proj || project(debts, S.plan.months, pm, target, THIS_YM);
  const sc = project(debts, S.plan.months, pm, target, THIS_YM, { delta, lump });
  const changed = delta !== 0 || Object.keys(lump).length;
  const yms = Array.from({ length: 13 }, (_, i) => ymAdd(THIS_YM, i));
  const cmp = MILES.map(([k, lab]) => {
    const b = base[k], s = sc[k];
    let chip = "";
    if (changed && b && s && b !== "done" && s !== "done") { const d = ymDiff(s, b); chip = d < 0 ? `<span class="chip good">${-d} mo sooner</span>` : d > 0 ? `<span class="chip bad">${d} mo later</span>` : `<span class="chip plain">Same</span>`; }
    return `<span>${esc(lab)}</span><span>${whenLabel(b)}</span><span><b>${whenLabel(s)}</b> ${chip}</span>`;
  }).join("");
  const n = Math.max(base.series.length, sc.series.length);
  const padTo = arr => arr.concat(Array(Math.max(0, n - arr.length)).fill(0));
  const ser = (base.series.length >= sc.series.length ? base.series : sc.series);
  el.innerHTML = `
    <div class="card"><div class="card-h"><h2>What if…</h2><button class="btn" data-act="wireset">Reset</button></div>
      <div class="card-b">
        <div class="grid2">
          <div class="field"><label for="wi-lump">One-time extra payment</label><input id="wi-lump" type="number" inputmode="decimal" step="50" value="${W.lumpAmt || ""}" placeholder="$0"></div>
          <div class="field"><label for="wi-lumpym">In</label><select id="wi-lumpym">${yms.map(m => `<option value="${m}" ${m === W.lumpYm ? "selected" : ""}>${ymLabel(m)}</option>`).join("")}</select></div>
          <div class="field"><label for="wi-ot">OT hours per pay period vs. plan: <b id="wi-otv">${W.otHours > 0 ? "+" : ""}${W.otHours}</b></label><input id="wi-ot" type="range" min="-10" max="20" step="1" value="${W.otHours}"></div>
          <div class="field"><label for="wi-cut">Spend less each month (+) or more (−)</label><input id="wi-cut" type="number" inputmode="decimal" step="50" value="${W.spendCut || ""}" placeholder="$0"></div>
        </div>
        <p class="note">${W.otHours ? `${W.otHours > 0 ? "+" : ""}${W.otHours} OT hours per pay period ≈ ${money(W.otHours * perHour)}/mo. ` : ""}Overtime can go up or down from the plan.</p>
        <div class="compare num"><span class="h">Milestone</span><span class="h">Current path</span><span class="h">What-if</span>${cmp}
          <span>Interest from here</span><span>${money(base.interest)}</span><span><b>${money(sc.interest)}</b> ${changed ? `<span class="chip ${sc.interest <= base.interest ? "good" : "bad"}">${sc.interest <= base.interest ? "saves " + money(base.interest - sc.interest) : "costs " + money(sc.interest - base.interest)}</span>` : ""}</span></div>
      </div></div>
    <div class="card"><div class="card-h"><h2>Total owed</h2><div class="legend"><span><i data-css="background:var(--accent)"></i>Current path</span>${changed ? `<span><i data-css="background:var(--alt)"></i>What-if</span>` : ""}</div></div>
      <div class="card-b">${lineChart([{ pts: padTo(base.series.map(s => s.total)), cls: "l1" }].concat(changed ? [{ pts: padTo(sc.series.map(s => s.total)), cls: "l2" }] : []), ser, { fmt: v => "$" + Math.round(v / 1000) + "k", label: "Total owed over time" })}</div></div>
    <div class="card"><div class="card-h"><h2>Monthly minimums</h2><div class="legend"><span><i data-css="background:var(--warn)"></i>Comfortable (${money(target)})</span></div></div>
      <div class="card-b">${lineChart([{ pts: padTo(base.series.map(s => s.mins)), cls: "l1" }].concat(changed ? [{ pts: padTo(sc.series.map(s => s.mins)), cls: "l2" }] : []), ser, { fmt: v => "$" + (v / 1000).toFixed(1) + "k", ref: target, refLabel: "Comfortable", label: "Monthly minimums over time" })}</div></div>`;
}

// ----- Payments -----
function renderPayments() {
  const el = $("#p-pay");
  const months = [...new Set(S.payments.map(p => (p.date || "").slice(0, 7)))].filter(Boolean).sort().reverse();
  if (!months.includes(THIS_YM)) months.unshift(THIS_YM);
  const list = S.payments.filter(p => payFilter === "all" || (p.date || "").startsWith(payFilter)).sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
  const sum = list.reduce((s, p) => s + p.amount, 0);
  el.innerHTML = `
    <div class="card">
      <div class="card-h"><h2>Payments</h2>
        <div class="acts"><select id="payfilter" aria-label="Month" class="btn">${months.map(m => `<option value="${m}" ${m === payFilter ? "selected" : ""}>${ymLabel(m)}</option>`).join("")}<option value="all" ${payFilter === "all" ? "selected" : ""}>All months</option></select>
          <button class="btn primary" data-act="pay" data-id="">Log payment</button></div></div>
      <div class="rows">${list.length ? list.map(p => `<div class="row">
          <div class="day num">${+p.date.slice(8, 10)}<small>${MON[+p.date.slice(5, 7) - 1]}</small></div>
          <div><div class="name">${esc(p.debtName)}</div>${p.note ? `<div class="meta">${esc(p.note)}</div>` : ""}</div>
          <div class="right"><span class="amt num">${money(p.amount, true)}</span><button class="btn danger" data-act="delpay" data-id="${esc(p.id)}">Delete</button></div>
        </div>`).join("") : `<div class="empty">No payments logged for ${ymLabel(payFilter)} yet.</div>`}</div>
      ${list.length ? `<div class="card-h" data-css="border-top:1px solid var(--line);border-bottom:0"><span class="muted">Total</span><b class="num">${money(sum, true)}</b></div>` : ""}
    </div>`;
}

// ---------- dialogs ----------
function openDialog(html, onSubmit, extraBtn) {
  $("#modal").innerHTML = `<div class="scrim" id="scrim"><form class="dialog" id="dlg" novalidate>${html}<div class="err" id="dlg-err" hidden></div>
    <div class="acts">${extraBtn ? `<button type="button" class="btn danger" id="dlg-extra">${extraBtn.label}</button><span class="spacer"></span>` : ""}<button type="button" class="btn" id="dlg-cancel">Cancel</button><button type="submit" class="btn primary" id="dlg-ok">Save</button></div></form></div>`;
  const close = () => { $("#modal").innerHTML = ""; document.removeEventListener("keydown", onKey); };
  const onKey = e => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  $("#dlg-cancel").onclick = close;
  $("#scrim").addEventListener("click", e => { if (e.target.id === "scrim") close(); });
  const err = $("#dlg-err");
  if (extraBtn) $("#dlg-extra").onclick = async ev => {
    const b = ev.currentTarget;
    if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = extraBtn.confirm; return; }
    try { const msg = await extraBtn.run(); close(); if (msg) toast(msg); } catch (x) { err.textContent = x.message || "Couldn't save."; err.hidden = false; }
  };
  $("#dlg").addEventListener("submit", async e => {
    e.preventDefault();
    err.hidden = true; $("#dlg-ok").disabled = true;
    try { const msg = await onSubmit(new FormData(e.target)); close(); if (msg) toast(msg); }
    catch (x) { err.textContent = x.message || "Couldn't save. Try again."; err.hidden = false; $("#dlg-ok").disabled = false; }
  });
  const first = $("#dlg input, #dlg select"); if (first) first.focus();
}
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
const num = (fd, k) => parseFloat(fd.get(k));
const slug = s => (s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "item") + "-" + Math.random().toString(36).slice(2, 6);

function payDialog(debtId) {
  const pm = paidThisMonth();
  const open = sortedDebts().filter(d => !d.paidOff);
  if (!open.length) return;
  const owed = d => r2(Math.max(0, Math.min(d.min - (pm.byDebt[d.id] || 0), d.balance)));
  const day = now.getDate();
  // Unpaid-this-month first (soonest due), then the rest in payoff order
  const ranked = open.slice().sort((a, b) => (owed(b) > 0) - (owed(a) > 0) || (owed(a) > 0 ? ((a.dueDay - day + 31) % 31) - ((b.dueDay - day + 31) % 31) : a.order - b.order));
  const sel = open.find(d => d.id === debtId) || ranked[0];
  const opt = d => `<label data-name="${esc(d.name.toLowerCase())}"><input type="radio" name="debt" value="${esc(d.id)}" ${d.id === sel.id ? "checked" : ""}>
      <span data-css="min-width:0"><span data-css="display:block;font-weight:500">${esc(d.name)}</span><span class="sub num">${owed(d) > 0 ? `${money(owed(d), true)} still due · due the ${d.dueDay}${ord(d.dueDay)}` : "Minimum paid this month"}</span></span>
      <span class="num small muted">${money(d.balance)}</span></label>`;
  openDialog(`<h2>Log a payment</h2>
    <input class="search" id="f-q" type="search" placeholder="Search debts" aria-label="Search debts" autocomplete="off">
    <div class="pick" id="f-pick" role="radiogroup" aria-label="Debt">${ranked.map(opt).join("")}</div>
    <div class="field"><label for="f-amt">Amount</label><input id="f-amt" name="amount" type="number" inputmode="decimal" step="0.01" min="0.01" value="${owed(sel) || ""}">
      <div class="presets" id="f-presets"></div></div>
    <div class="grid2"><div class="field"><label for="f-date">Date</label><input id="f-date" name="date" type="date" value="${TODAY}"></div>
    <div class="field"><label for="f-note">Note (optional)</label><input id="f-note" name="note" type="text" maxlength="120" placeholder="e.g. extra from 3rd paycheck"></div></div>
    <button type="button" class="btn link" data-act="batch" data-css="align-self:flex-start">Paying several? Log them all at once</button>`,
  async fd => {
    const d = S.debts.find(x => x.id === fd.get("debt"));
    const amount = r2(num(fd, "amount")), date = fd.get("date") || TODAY;
    if (!d) throw new Error("Pick a debt.");
    if (!(amount > 0)) throw new Error("Enter an amount above $0.");
    await savePayment(d, amount, date, (fd.get("note") || "").trim());
    return d.balance - amount <= 0.005 ? `${d.name} is paid off!` : `Logged ${money(amount, true)} to ${d.name}`;
  });
  const presets = () => {
    const d = S.debts.find(x => x.id === $("#dlg input[name=debt]:checked")?.value); if (!d) return;
    const opts = [];
    if (owed(d) > 0) opts.push(["Minimum still due", owed(d)]);
    opts.push(["Full minimum", d.min], ["Pay it off", d.balance]);
    $("#f-presets").innerHTML = opts.map(([l, v]) => `<button type="button" class="chip info" data-css="border:0;cursor:pointer;padding:5px 10px" data-amt="${v}">${l} · ${money(v, true)}</button>`).join("");
  };
  presets();
  $("#f-pick").addEventListener("change", () => { presets(); const d = S.debts.find(x => x.id === $("#dlg input[name=debt]:checked").value); $("#f-amt").value = owed(d) || ""; });
  $("#f-presets").addEventListener("click", e => { const b = e.target.closest("[data-amt]"); if (b) $("#f-amt").value = b.dataset.amt; });
  $("#f-q").addEventListener("input", e => {
    const v = e.target.value.trim().toLowerCase();
    for (const l of $("#f-pick").children) l.hidden = !!v && !l.dataset.name.includes(v);
    const vis = [...$("#f-pick").children].filter(l => !l.hidden);
    const cur = $("#dlg input[name=debt]:checked")?.closest("label");
    if (vis.length && (!cur || cur.hidden)) { const r = vis[0].querySelector("input"); r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
  });
  $("#f-q").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); const first = [...$("#f-pick").children].find(l => !l.hidden); if (first) { first.querySelector("input").checked = true; first.querySelector("input").dispatchEvent(new Event("change", { bubbles: true })); $("#f-amt").focus(); } } });
  $("#f-q").focus();
}
async function savePayment(d, amount, date, note) {
  const fresh = S.debts.find(x => x.id === d.id) || d;
  const applied = r2(Math.min(amount, fresh.balance)), nb = r2(fresh.balance - applied);
  await store.add("payments", { debtId: d.id, debtName: d.name, date, amount, applied, note: note || "", createdAt: new Date().toISOString() });
  await store.update("debts", d.id, nb <= 0.005 ? { balance: 0, paidOff: true, paidOffOn: date } : { balance: nb });
  fresh.balance = nb;
}
function batchDialog() {
  const pm = paidThisMonth();
  const items = sortedDebts().filter(d => !d.paidOff).map(d => ({ d, owe: r2(Math.max(0, Math.min(d.min - (pm.byDebt[d.id] || 0), d.balance))) })).filter(x => x.owe > 0).sort((a, b) => a.d.dueDay - b.d.dueDay);
  if (!items.length) { toast("Every minimum is already paid this month."); return; }
  const day = now.getDate();
  openDialog(`<h2>Pay several at once</h2><p class="note">Minimums still due in ${MON[now.getMonth()]}, soonest first. Tick what you paid and adjust any amount.</p>
    <div class="acts"><button type="button" class="btn" id="b-due">Tick everything due by today</button><button type="button" class="btn" id="b-none">Clear</button></div>
    <div class="batch">${items.map(({ d, owe }, i) => `<label class="bi"><input type="checkbox" name="on" value="${i}" ${d.dueDay <= day ? "checked" : ""}>
      <span data-css="min-width:0"><span data-css="display:block;font-weight:500">${esc(d.name)}</span><span class="sub small muted">Due the ${d.dueDay}${ord(d.dueDay)}${d.dueDay < day ? " · past due" : ""}</span></span>
      <input type="number" name="amt${i}" inputmode="decimal" step="0.01" min="0" value="${owe}" aria-label="Amount for ${esc(d.name)}"></label>`).join("")}</div>
    <div class="field" data-css="max-width:200px"><label for="b-date">Date paid</label><input id="b-date" name="date" type="date" value="${TODAY}"></div>
    <div class="totals small"><div><span class="muted">Ticked</span><b id="b-tot">$0</b></div></div>`,
  async fd => {
    const picks = fd.getAll("on").map(i => ({ ...items[+i], amt: r2(num(fd, "amt" + i)) })).filter(x => x.amt > 0);
    if (!picks.length) throw new Error("Tick at least one payment.");
    const date = fd.get("date") || TODAY;
    for (const x of picks) await savePayment(x.d, x.amt, date, "");
    return `Logged ${picks.length} payment${picks.length > 1 ? "s" : ""} · ${money(picks.reduce((s, x) => s + x.amt, 0), true)}`;
  });
  const tot = () => { const f = new FormData($("#dlg")); const t = f.getAll("on").reduce((s, i) => s + (parseFloat(f.get("amt" + i)) || 0), 0); $("#b-tot").textContent = money(t, true); $("#dlg-ok").textContent = `Log ${f.getAll("on").length} payments`; };
  $("#dlg").addEventListener("input", tot); $("#dlg").addEventListener("change", tot);
  $("#b-due").onclick = () => { for (const c of document.querySelectorAll("#dlg input[name=on]")) c.checked = items[+c.value].d.dueDay <= day; tot(); };
  $("#b-none").onclick = () => { for (const c of document.querySelectorAll("#dlg input[name=on]")) c.checked = false; tot(); };
  tot();
}
function balDialog(debtId) {
  const d = S.debts.find(x => x.id === debtId); if (!d) return;
  openDialog(`<h2>Update balance</h2><p class="note">${esc(d.name)}. Use the current balance from the statement or app. This doesn't add a payment.</p>
    <div class="field"><label for="b-amt">Current balance</label><input id="b-amt" name="balance" type="number" inputmode="decimal" step="0.01" min="0" value="${d.balance}"></div>
    <div class="grid2"><div class="field"><label for="b-min">Minimum payment</label><input id="b-min" name="min" type="number" inputmode="decimal" step="0.01" min="0" value="${d.min}"></div>
    <div class="field"><label for="b-apr">APR %</label><input id="b-apr" name="apr" type="number" inputmode="decimal" step="0.01" min="0" value="${r2(d.apr * 100)}"></div></div>
    <div class="field"><label for="b-date">As of</label><input id="b-date" name="date" type="date" value="${TODAY}"></div>`,
  async fd => {
    const bal = r2(num(fd, "balance")), mn = r2(num(fd, "min")), apr = num(fd, "apr");
    if (!(bal >= 0)) throw new Error("Enter the balance (0 or more).");
    if (!(mn >= 0)) throw new Error("Enter the minimum payment.");
    if (!(apr >= 0)) throw new Error("Enter the APR (0 or more).");
    const date = fd.get("date") || TODAY;
    const upd = { balance: bal, min: mn, apr: r2(apr) / 100, balanceAsOf: date, balanceSource: "statement", paidOff: bal <= 0.005 };
    if (bal <= 0.005) upd.paidOffOn = date;
    await store.update("debts", d.id, upd);
    return `Updated ${d.name}`;
  });
}

function debtDialog(debtId) {
  const d = S.debts.find(x => x.id === debtId);
  const isNew = !d;
  const v = d || { name: "", balance: "", min: "", apr: 0, dueDay: 15, kind: "card", promoEnds: "", aprAfter: "" };
  openDialog(`<h2>${isNew ? "Add a debt" : "Edit debt"}</h2>
    <div class="field"><label for="d-name">Name</label><input id="d-name" name="name" type="text" maxlength="60" value="${esc(v.name)}" placeholder="e.g. New store card"></div>
    <div class="grid2">
      <div class="field"><label for="d-bal">Balance</label><input id="d-bal" name="balance" type="number" inputmode="decimal" step="0.01" min="0" value="${v.balance}"></div>
      <div class="field"><label for="d-min">Monthly minimum</label><input id="d-min" name="min" type="number" inputmode="decimal" step="0.01" min="0" value="${v.min}"></div>
      <div class="field"><label for="d-apr">APR %</label><input id="d-apr" name="apr" type="number" inputmode="decimal" step="0.01" min="0" value="${v.apr === "" ? "" : r2(v.apr * 100)}"></div>
      <div class="field"><label for="d-due">Due day</label><input id="d-due" name="due" type="number" min="1" max="31" step="1" value="${v.dueDay}"></div>
      <div class="field"><label for="d-kind">Type</label><select id="d-kind" name="kind">${[["card", "Credit card"], ["loan", "Loan"], ["paylater", "Pay-later plan"]].map(([k, l]) => `<option value="${k}" ${v.kind === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      ${isNew ? `<div class="field"><label for="d-pos">Payoff position</label><select id="d-pos" name="pos"><option value="top">First (pay off next)</option><option value="bottom" selected>Last</option></select></div>` : ""}
      <div class="field"><label for="d-promo">Promo rate ends (optional)</label><input id="d-promo" name="promo" type="month" value="${esc(v.promoEnds || "")}"></div>
      <div class="field"><label for="d-after">APR % after promo</label><input id="d-after" name="after" type="number" inputmode="decimal" step="0.01" min="0" value="${v.aprAfter ? r2(v.aprAfter * 100) : ""}"></div>
    </div>`,
  async fd => {
    const name = (fd.get("name") || "").trim(), bal = r2(num(fd, "balance")), mn = r2(num(fd, "min")), apr = num(fd, "apr") || 0, due = Math.round(num(fd, "due"));
    if (!name) throw new Error("Give the debt a name.");
    if (!(bal >= 0)) throw new Error("Enter the balance.");
    if (!(mn >= 0)) throw new Error("Enter the monthly minimum.");
    if (!(due >= 1 && due <= 31)) throw new Error("Due day must be 1–31.");
    const promo = fd.get("promo") || null, after = num(fd, "after");
    const body = { name, balance: bal, min: mn, apr: r2(apr) / 100, dueDay: due, kind: fd.get("kind"), promoEnds: promo, aprAfter: promo && after >= 0 ? r2(after) / 100 : null };
    if (isNew) {
      const ords = S.debts.map(x => x.order);
      const order = fd.get("pos") === "top" ? Math.min(0, ...ords.filter(o => o != null)) - 1 : Math.max(0, ...ords) + 1;
      await store.insert("debts", slug(name), { ...body, order, startBalance: bal, balanceAsOf: TODAY, balanceSource: "statement", paidOff: bal <= 0.005, note: "" });
      return `Added ${name}`;
    }
    await store.update("debts", d.id, body);
    return `Saved ${name}`;
  }, isNew ? null : { label: "Delete debt", confirm: "Tap again to delete", run: async () => { await store.remove("debts", d.id); return `Deleted ${d.name}`; } });
}

function billDialog(id) {
  const b = S.bills.find(x => x.id === id), isNew = !b;
  const v = b || { name: "", amount: "", dueDay: 1 };
  openDialog(`<h2>${isNew ? "Add a bill" : "Edit bill"}</h2>
    <div class="field"><label for="bl-name">Name</label><input id="bl-name" name="name" type="text" maxlength="60" value="${esc(v.name)}" placeholder="e.g. Car registration"></div>
    <div class="grid2"><div class="field"><label for="bl-amt">Monthly amount</label><input id="bl-amt" name="amount" type="number" inputmode="decimal" step="0.01" min="0" value="${v.amount}"></div>
    <div class="field"><label for="bl-due">Due day</label><input id="bl-due" name="due" type="number" min="1" max="31" step="1" value="${v.dueDay}"></div></div>`,
  async fd => {
    const name = (fd.get("name") || "").trim(), amount = r2(num(fd, "amount")), due = Math.round(num(fd, "due"));
    if (!name) throw new Error("Give the bill a name.");
    if (!(amount >= 0)) throw new Error("Enter the amount.");
    if (!(due >= 1 && due <= 31)) throw new Error("Due day must be 1–31.");
    if (isNew) { await store.insert("bills", slug(name), { name, amount, dueDay: due, order: S.bills.length }); return `Added ${name}`; }
    await store.update("bills", b.id, { name, amount, dueDay: due }); return `Saved ${name}`;
  }, isNew ? null : { label: "Delete bill", confirm: "Tap again to delete", run: async () => { await store.remove("bills", b.id); return `Deleted ${b.name}`; } });
}

function settingsDialog() {
  const st = S.settings || {}, target = S.plan?.comfortTarget ?? 520;
  openDialog(`<h2>Settings</h2>
    <div class="grid2">
      <div class="field"><label for="st-a">${people[0]}'s usual check</label><input id="st-a" name="a" type="number" step="0.01" value="${st.checkA ?? ""}"></div>
      <div class="field"><label for="st-b">${people[1]}'s usual check</label><input id="st-b" name="b" type="number" step="0.01" value="${st.checkB ?? ""}"></div>
      <div class="field"><label for="st-anchor">A recent payday</label><input id="st-anchor" name="anchor" type="date" value="${st.paydayAnchor || ""}"></div>
      <div class="field"><label for="st-other">Freelance income (monthly)</label><input id="st-other" name="other" type="number" step="0.01" value="${st.otherAmount ?? ""}"></div>
      <div class="field"><label for="st-side">Weekend job</label><input id="st-side" name="side" type="number" step="0.01" value="${st.sideAmount ?? ""}"></div>
      <div class="field"><label for="st-sday">Weekend job pay day</label><input id="st-sday" name="sday" type="number" min="1" max="31" value="${st.sideDay ?? 20}"></div>
      <div class="field"><label for="st-cush">Cushion to keep</label><input id="st-cush" name="cushion" type="number" step="50" value="${st.cushion ?? 400}"></div>
      <div class="field"><label for="st-target">Comfortable minimums</label><input id="st-target" name="target" type="number" step="50" value="${target}"></div>
    </div>
    <h3>Monthly spending targets</h3>
    <div class="grid2">${cats().map((c, i) => `<div class="field"><label for="st-c${i}">${esc(c.name)}</label><input id="st-c${i}" name="c_${esc(c.id)}" type="number" step="5" min="0" value="${c.monthly}"></div>`).join("")}</div>`,
  async fd => {
    const categories = cats().map(c => ({ ...c, monthly: Math.max(0, num(fd, "c_" + c.id) || 0) }));
    await store.patch("settings", { checkA: num(fd, "a") || 0, checkB: num(fd, "b") || 0, paydayAnchor: fd.get("anchor") || st.paydayAnchor, otherAmount: num(fd, "other") || 0,
      sideAmount: num(fd, "side") || 0, sideDay: Math.round(num(fd, "sday")) || 20, cushion: num(fd, "cushion") || 0, categories });
    const t = num(fd, "target");
    if (t > 0 && t !== target) await store.patch("plan", { comfortTarget: t });
    paydayInputs = {};
    return "Settings saved";
  });
}

async function toggleBill(id) {
  try { const cur = { ...(S.billpaid[THIS_YM] || {}) }; if (cur[id]) delete cur[id]; else cur[id] = TODAY; await store.setBillsPaid(THIS_YM, cur); }
  catch (x) { toast(x.message || "Couldn't save."); }
}
async function confirmTap(btn, fn) {
  if (btn.dataset.confirm !== "1") { btn.dataset.confirm = "1"; btn.textContent = "Tap again"; setTimeout(() => { if (btn.isConnected) { btn.dataset.confirm = ""; btn.textContent = "Delete"; } }, 4000); return; }
  try { await fn(); } catch (x) { toast(x.message || "Couldn't delete."); }
}
async function deletePayment(id, btn) {
  confirmTap(btn, async () => {
    const p = S.payments.find(x => x.id === id); if (!p) return;
    const d = S.debts.find(x => x.id === p.debtId);
    await store.remove("payments", id);
    if (d) await store.update("debts", d.id, { balance: r2(d.balance + (p.applied ?? p.amount)), paidOff: false });
    toast("Payment deleted and balance restored");
  });
}
async function move(id, dir) {
  try {
    const open = sortedDebts().filter(d => !d.paidOff), i = open.findIndex(d => d.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= open.length) return;
    const a = open[i], b = open[j];
    await store.update("debts", a.id, { order: b.order });
    await store.update("debts", b.id, { order: a.order });
  } catch (x) { toast(x.message || "Couldn't reorder."); }
}

// ---------- events ----------
document.addEventListener("click", e => {
  const b = e.target.closest("button[data-act]");
  if (b) {
    const { act, id } = b.dataset;
    const fns = { pay: () => payDialog(id), bal: () => balDialog(id), bill: () => toggleBill(id), delpay: () => deletePayment(id, b), editdebt: () => debtDialog(id), adddebt: () => debtDialog(null),
      editbill: () => billDialog(id), addbill: () => billDialog(null), settings: settingsDialog, up: () => move(id, -1), down: () => move(id, 1),
      wkprev: () => { weekOf = addDays(weekOf, -7); renderSpend(); }, wknext: () => { weekOf = addDays(weekOf, 7); renderSpend(); },
      delspend: () => confirmTap(b, async () => { await store.remove("spending", id); toast("Deleted"); }),
      impread: () => { const t = $("#imp-text"); if (t) IMP.text = t.value; readPaste(); }, impsample: () => { IMP.text = sampleTransactions(); renderSpend(); }, impcancel: () => { IMP.rows = null; renderSpend(); }, impgo: runImport,
      dtoggle: () => { DV.open = DV.open === id ? null : id; renderDebts(sortedDebts()); },
      dfilter: () => { DV.filter = id; DV.open = null; renderDebts(sortedDebts()); },
      mshow: () => { MV.show = id; render(); },
      batch: () => { $("#modal").innerHTML = ""; batchDialog(); },
      wireset: () => { Object.assign(W, { lumpAmt: 0, lumpYm: THIS_YM, otHours: 0, spendCut: 0 }); render(); } };
    (fns[act] || (() => {}))();
    return;
  }
  const t = e.target.closest("[data-tab]"); if (t) setTab(t.dataset.tab);
});
document.addEventListener("change", e => {
  const id = e.target.id;
  if (e.target.dataset.imp != null) { const r = IMP.rows?.[+e.target.dataset.imp]; if (r) { r.on = e.target.checked; renderSpend(); } return; }
  if (e.target.dataset.impv != null) { const r = IMP.rows?.[+e.target.dataset.impv]; if (r) { r.v = e.target.value; r.dup = isDup(r, r.v); r.on = r.v !== "x"; r.why = r.v === r.auto ? r.why : "Changed by you"; renderSpend(); } return; }
  if (id === "dv-sort") { DV.sort = e.target.value; renderDebts(sortedDebts()); return; }
  if (id === "payfilter") { payFilter = e.target.value; renderPayments(); }
  if (id === "pd-sel") { paydaySel = e.target.value; renderPayday(); }
  if (id === "wi-lumpym") { W.lumpYm = e.target.value; render(); }
  if (["pd-a", "pd-b", "pd-bal"].includes(id)) { const k = id.slice(3); paydayInputs[paydaySel][k] = parseFloat(e.target.value) || 0; renderPayday(); }
  if (id === "wi-lump") { W.lumpAmt = parseFloat(e.target.value) || 0; render(); }
  if (id === "wi-cut") { W.spendCut = parseFloat(e.target.value) || 0; render(); }
  if (id === "wi-ot") { W.otHours = +e.target.value; render(); }
});
document.addEventListener("input", e => { if (e.target.id === "dv-q") { DV.q = e.target.value; DV.open = null; renderDebts(sortedDebts()); return; } if (e.target.id === "imp-text") IMP.text = e.target.value; if (e.target.id === "wi-ot") { const v = +e.target.value; $("#wi-otv").textContent = (v > 0 ? "+" : "") + v; } });
document.addEventListener("submit", async e => {
  if (e.target.id !== "sp-form") return;
  e.preventDefault();
  const fd = new FormData(e.target), amount = r2(parseFloat(fd.get("amount")));
  if (!(amount > 0)) { toast("Enter an amount above $0"); $("#sp-amt").focus(); return; }
  try {
    const date = fd.get("date") || TODAY;
    await store.add("spending", { date, amount, category: fd.get("category"), note: (fd.get("note") || "").trim(), createdAt: new Date().toISOString() });
    toast(`Added ${money(amount, true)}`);
    if (weekStart(date) !== weekOf) weekOf = weekStart(date);
    setTimeout(() => { const a = $("#sp-amt"); if (a) { a.value = ""; a.focus(); } }, 0);
  } catch (x) { toast(x.message || "Couldn't save."); }
});
function setTab(t) {
  tab = t; try { sessionStorage.setItem("debt-demo-tab", t); } catch (e) {}
  for (const b of document.querySelectorAll("[data-tab]")) b.setAttribute("aria-selected", String(b.dataset.tab === t));
  for (const p of ["month", "payday", "spend", "debts", "whatif", "pay"]) $("#p-" + p).hidden = t !== p;
}
setTab(["month", "payday", "spend", "debts", "whatif", "pay"].includes(tab) ? tab : "month");
render();

// ---------- data ----------
function load(tables) {
  Object.assign(S, tables, { billpaid: Object.fromEntries(Object.entries(tables.billpaid).map(([month, v]) => [month, v.paid])), loaded: { debts: true } });
}
let frame = 0;
const demo = { rules: {}, ...makeDemo() };
store = createStore(demo, tables => { load(tables); cancelAnimationFrame(frame); frame = requestAnimationFrame(render); });
load(demo);
$("#planline").textContent = "Plan: " + S.plan.planVersion;
render();
