/*
 * Cake and bake pricing calculator for mintwavestudio.com.
 *
 * Same formula as the Sweet Ledger app (sweet_ledger/lib/domain/pricing.dart):
 *   cost  = ingredients + packaging + hours × wage + overhead (% of ingredient cost)
 *   price = cost per piece / (1 − margin), rounded UP to the chosen step (rounding never eats the margin)
 * Defaults also match the app: 10 % overhead, 30 % margin, round up to 0.50.
 *
 * Mount: <div id="cake-calc"></div>
 */
(() => {
  "use strict";
  const host = document.getElementById("cake-calc");
  if (!host) return;

  /* Currency, a modest starting wage (same table as the app) and the rounding step to start with. */
  const CURRENCIES = [
    ["USD", 15, 0.5], ["EUR", 15, 0.5], ["GBP", 15, 0.5], ["CAD", 15, 0.5], ["AUD", 15, 0.5],
    ["BRL", 25, 0.5], ["MXN", 80, 5], ["INR", 200, 10], ["ZAR", 60, 5], ["NZD", 15, 0.5]
  ];
  const REGION_CURRENCY = {
    US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "NZD", BR: "BRL", MX: "MXN", IN: "INR", ZA: "ZAR", IE: "EUR",
    DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", BE: "EUR", AT: "EUR", FI: "EUR", PT: "EUR"
  };
  const STEPS = [0, 0.1, 0.5, 1, 5, 10];

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  /* Words come from <script type="application/json" id="sl-i18n"> (English key -> text), so one file serves every language. */
  const T = (() => { try { return JSON.parse(document.getElementById("sl-i18n").textContent); } catch (e) { return {}; } })();
  const L = (k, vars) => String(T[k] ?? k).replace(/\{(\w+)\}/g, (m, n) => (vars && n in vars ? vars[n] : m));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const region = ((navigator.language || "en-US").split("-")[1] || "US").toUpperCase();
  const guessCur = REGION_CURRENCY[region] || "USD";
  const curRow = code => CURRENCIES.find(c => c[0] === code) || CURRENCIES[0];
  const saved = store.get("cakecalc.v1") || {};
  const cur0 = curRow(saved.cur || guessCur);

  const v = {
    cur: cur0[0], ing: saved.ing ?? 14, pack: saved.pack ?? 3, hours: saved.hours ?? 2.5,
    wage: saved.wage ?? cur0[1], over: saved.over ?? 10, margin: saved.margin ?? 30,
    pieces: saved.pieces ?? 1, step: saved.step ?? cur0[2]
  };

  const num = (name, label, attrs, hint) => `
    <label class="field">${esc(L(label))}
      <input type="number" name="${name}" inputmode="decimal" ${attrs}>
      ${hint ? `<small class="field-hint">${esc(L(hint))}</small>` : ""}
    </label>`;

  host.classList.add("calc");
  host.innerHTML = `
    <div class="calc-fields">
      <label class="field">${esc(L("Currency"))}
        <select name="cur">${CURRENCIES.map(c => `<option value="${c[0]}">${c[0]}</option>`).join("")}</select>
      </label>
      ${num("ing", "Ingredients for the bake", 'min="0" step="0.01"', "What the flour, butter, eggs and the rest cost")}
      ${num("pack", "Packaging and extras", 'min="0" step="0.01"', "Box, cake board, liners, toppers")}
      ${num("hours", "Your time (hours)", 'min="0" step="0.25"', "Baking, decorating, shopping, cleaning up")}
      ${num("wage", "Your hourly wage", 'min="0" step="0.5"', "What you pay yourself per hour")}
      ${num("over", "Overhead (% of ingredients)", 'min="0" max="100" step="1"', "Oven power or gas, water, wear. 10 % is a common start")}
      ${num("margin", "Profit margin (%)", 'min="0" max="90" step="1"', "Share of the price you keep as profit")}
      ${num("pieces", "Sold as how many pieces", 'min="1" step="1"', "1 for a whole cake, 24 for two dozen cupcakes")}
      <label class="field">${esc(L("Round prices up to"))}
        <select name="step"></select>
      </label>
    </div>
    <div class="calc-result" aria-live="polite"></div>`;

  const $ = s => host.querySelector(s);
  const out = $(".calc-result");
  const stepSel = $('select[name="step"]');

  let fmt, fmtStep;
  function setCurrency(code) {
    const loc = navigator.language || "en-US";
    fmt = new Intl.NumberFormat(loc, { style: "currency", currency: code });
    fmtStep = s => (s === 0 ? L("No rounding") : fmt.format(s));
    stepSel.innerHTML = STEPS.map(s => `<option value="${s}">${esc(fmtStep(s))}</option>`).join("");
  }

  setCurrency(v.cur);
  $('select[name="cur"]').value = v.cur;
  for (const k of ["ing", "pack", "hours", "wage", "over", "margin", "pieces"]) $(`input[name="${k}"]`).value = v[k];
  stepSel.value = String(v.step);

  /* Round up to the step, in cents, so 2.70 → 3.00 with a 0.50 step and never down. */
  const roundUp = (x, step) => {
    if (!(step > 0)) return Math.ceil(x * 100 - 1e-6) / 100;
    const c = Math.round(step * 100);
    return Math.ceil((x * 100 - 1e-6) / c) * c / 100;
  };
  const pct = x => `${(Math.round(x * 10) / 10).toLocaleString(navigator.language || "en-US")} %`;

  function read() {
    const n = k => {
      const x = parseFloat($(`input[name="${k}"]`).value);
      return Number.isFinite(x) && x >= 0 ? x : 0;
    };
    v.cur = $('select[name="cur"]').value;
    v.ing = n("ing"); v.pack = n("pack"); v.hours = n("hours"); v.wage = n("wage");
    v.over = Math.min(n("over"), 100); v.margin = Math.min(n("margin"), 90);
    v.pieces = Math.max(1, Math.round(n("pieces")) || 1);
    v.step = parseFloat(stepSel.value) || 0;
  }

  function render() {
    read();
    const labor = v.hours * v.wage;
    const overhead = v.ing * v.over / 100;
    const total = v.ing + v.pack + labor + overhead;
    const perPiece = total / v.pieces;
    const price = roundUp(perPiece / (1 - v.margin / 100), v.step);
    const profit = price - perPiece;
    const margin = price > 0 ? profit / price * 100 : 0;
    const markup = perPiece > 0 ? profit / perPiece * 100 : 0;
    const many = v.pieces > 1;

    if (total <= 0) {
      out.innerHTML = `<p class="result-sub">${esc(L("Enter what the bake costs you to see a price."))}</p>`;
      return;
    }
    const row = (k, val, strong) => `<tr${strong ? ' class="total"' : ""}><td>${esc(L(k[0], k[1]))}</td><td>${strong ? "<strong>" : ""}${esc(val)}${strong ? "</strong>" : ""}</td></tr>`;
    out.innerHTML = `
      <div class="result-hero">
        <span class="label">${esc(L(many ? "Charge per piece" : "Charge"))}</span>
        <span class="date">${esc(fmt.format(price))}</span>
      </div>
      <p class="result-sub">${esc(L(many ? "{total} for all {n}. You keep {profit} profit on the batch after paying yourself {labor} for your time." : "You keep {profit} profit after paying yourself {labor} for your time.", { total: fmt.format(price * v.pieces), n: v.pieces, profit: fmt.format(profit * v.pieces), labor: fmt.format(labor) }))}</p>
      <div class="table-wrap"><table class="data-table"><tbody>
        ${row(["Ingredients"], fmt.format(v.ing))}
        ${row(["Packaging and extras"], fmt.format(v.pack))}
        ${row(["Your time ({h} h × {wage})", { h: v.hours, wage: fmt.format(v.wage) }], fmt.format(labor))}
        ${row(["Overhead ({p} % of ingredients)", { p: v.over }], fmt.format(overhead))}
        ${row(["What the bake costs you"], fmt.format(total), true)}
        ${many ? row(["Cost per piece"], fmt.format(perPiece)) : ""}
        ${row([many ? "Price per piece" : "Price"], fmt.format(price), true)}
        ${row([many ? "Profit per piece" : "Profit"], fmt.format(profit))}
        ${row(["Profit margin"], pct(margin))}
        ${row(["Same thing as a markup on cost"], pct(markup))}
      </tbody></table></div>`;
    store.set("cakecalc.v1", v);
  }

  host.addEventListener("change", e => {
    if (e.target.name === "cur") {
      const row = curRow(e.target.value);
      setCurrency(row[0]);
      stepSel.value = String(row[2]);
      $('input[name="wage"]').value = row[1];
    }
    render();
  });
  host.addEventListener("input", render);
  render();
})();
