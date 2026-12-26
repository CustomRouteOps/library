/*
 * charge-account.js — balance, past-due and credit check for customer charge accounts.
 * Pure functions, no DOM, no dependencies.
 *
 * Model:
 *   balance  = opening balances + sales put on account - payments
 *   past due = payments clear the oldest charges first (FIFO); whatever is left of a
 *              charge older than the customer's terms is past due. An opening balance
 *              counts as due on the day it was imported.
 *
 * Usage:
 *   const a = ChargeAccount.summary({
 *     today: "2026-12-26", terms: 30, limit: 1500,
 *     charges:  [{date:"2026-11-01", amount:120.5}, ...],   // on-account sales
 *     openings: [{date:"2026-07-01", amount:400}],           // imported starting balances
 *     payments: [{date:"2026-12-06", amount:300}],
 *   });
 *   // a = {balance, pastDue, oldestDue, available, over, lastPayment}
 *   ChargeAccount.wouldExceed(a, 250) // true if a new on-account sale of $250 passes the limit
 */
const ChargeAccount = (() => {
  const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
  function summary({today, terms = 30, limit = 0, charges = [], openings = [], payments = []}) {
    const debits = openings.map(o => ({date: o.date, due: o.date, amt: +o.amount || 0}))
      .concat(charges.map(c => ({date: c.date, due: addDays(c.date, terms), amt: +c.amount || 0})))
      .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const paid = payments.reduce((s, p) => s + (+p.amount || 0), 0);
    let credit = paid, pastDue = 0, oldestDue = "";
    debits.forEach(d => { const used = Math.min(credit, d.amt); credit -= used; const left = d.amt - used; if (left > 0.004 && d.due < today) { pastDue += left; if (!oldestDue) oldestDue = d.due; } });
    const balance = r2(debits.reduce((s, d) => s + d.amt, 0) - paid);
    return {balance, pastDue: r2(pastDue), oldestDue, available: limit ? r2(limit - balance) : null, over: !!limit && balance > limit,
      lastPayment: payments.map(p => p.date).sort().pop() || ""};
  }
  const wouldExceed = (acct, amount) => acct.available !== null && amount > acct.available;
  return {summary, wouldExceed};
})();
