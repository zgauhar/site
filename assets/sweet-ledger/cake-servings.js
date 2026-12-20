/*
 * Cake servings and price-per-serving tool for mintwavestudio.com.
 * Servings per tin size follow the widely used Wilton chart (two layers, about 4 in / 10 cm tall):
 * party slices about 1½ × 2 in, wedding slices about 1 × 2 in.
 *
 * Mount: <div id="cake-servings"></div>
 */
(() => {
  "use strict";
  const host = document.getElementById("cake-servings");
  if (!host) return;

  // inches: [party, wedding]
  const CHART = {
    round: { 6: [12, 12], 8: [20, 24], 9: [24, 32], 10: [28, 38], 12: [40, 56], 14: [63, 78], 16: [77, 100] },
    square: { 6: [12, 18], 8: [20, 32], 10: [30, 50], 12: [48, 72], 14: [63, 98], 16: [80, 128] }
  };
  const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "BRL", "MXN", "INR", "ZAR", "NZD"];
  const REGION_CURRENCY = {
    US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "NZD", BR: "BRL", MX: "MXN", IN: "INR", ZA: "ZAR", IE: "EUR",
    DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", BE: "EUR", AT: "EUR", FI: "EUR", PT: "EUR"
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  /* Words come from <script type="application/json" id="sl-i18n"> (English key -> text), so one file serves every language. */
  const T = (() => { try { return JSON.parse(document.getElementById("sl-i18n").textContent); } catch (e) { return {}; } })();
  const L = (k, vars) => String(T[k] ?? k).replace(/\{(\w+)\}/g, (m, n) => (vars && n in vars ? vars[n] : m));
  const region = ((navigator.language || "en-US").split("-")[1] || "US").toUpperCase();
  const s0 = store.get("cakeservings.v1") || {};
  const v = { shape: s0.shape || "round", size: s0.size || 8, style: s0.style || "party", per: s0.per ?? 4, cur: s0.cur || REGION_CURRENCY[region] || "USD" };

  host.classList.add("calc");
  host.innerHTML = `
    <div class="calc-fields">
      <label class="field">${esc(L("Shape"))} <select name="shape"><option value="round">${esc(L("Round"))}</option><option value="square">${esc(L("Square"))}</option></select></label>
      <label class="field">${esc(L("Tin size"))} <select name="size"></select></label>
      <label class="field">${esc(L("Slice size"))} <select name="style"><option value="party">${esc(L("Party (about 1½ × 2 in)"))}</option><option value="wedding">${esc(L("Wedding (about 1 × 2 in)"))}</option></select></label>
      <label class="field">${esc(L("Currency"))} <select name="cur">${CURRENCIES.map(c => `<option>${c}</option>`).join("")}</select></label>
      <label class="field">${esc(L("Price per serving"))} <input type="number" name="per" min="0" step="0.25" inputmode="decimal"></label>
    </div>
    <div class="calc-result" aria-live="polite"></div>`;
  const $ = s => host.querySelector(s);

  function sizes() {
    const sel = $('select[name="size"]');
    sel.innerHTML = Object.keys(CHART[v.shape]).map(n => `<option value="${n}">${esc(L("{in} in ({cm} cm)", { in: n, cm: Math.round(n * 2.54) }))}</option>`).join("");
    if (!CHART[v.shape][v.size]) v.size = 8;
    sel.value = String(v.size);
  }
  $('select[name="shape"]').value = v.shape;
  $('select[name="style"]').value = v.style;
  $('select[name="cur"]').value = v.cur;
  $('input[name="per"]').value = v.per;
  sizes();

  function render() {
    const fmt = new Intl.NumberFormat(navigator.language || "en-US", { style: "currency", currency: v.cur });
    const [party, wedding] = CHART[v.shape][v.size];
    const n = v.style === "party" ? party : wedding;
    const per = Math.max(0, parseFloat(v.per) || 0);
    $(".calc-result").innerHTML = `
      <div class="result-hero"><span class="label">${esc(L(v.shape === "round" ? "{in} in ({cm} cm) round cake" : "{in} in ({cm} cm) square cake", { in: v.size, cm: Math.round(v.size * 2.54) }))}</span><span class="date">${esc(L("{n} servings", { n }))}</span></div>
      <p class="result-sub">${esc(L("{party} party or {wedding} wedding servings for a two-layer cake about 4 in (10 cm) tall.", { party, wedding }))}${per > 0 ? " " + esc(L("At {per} a serving the cake is {total}.", { per: fmt.format(per), total: fmt.format(per * n) })) : ""}</p>`;
    store.set("cakeservings.v1", v);
  }
  host.addEventListener("change", e => {
    const t = e.target;
    if (t.name === "shape") { v.shape = t.value; sizes(); }
    else if (t.name === "size") v.size = +t.value;
    else if (t.name) v[t.name] = t.value;
    render();
  });
  host.addEventListener("input", e => { if (e.target.name === "per") { v.per = e.target.value; render(); } });
  render();
})();
