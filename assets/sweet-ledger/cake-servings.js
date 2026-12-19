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
  const region = ((navigator.language || "en-US").split("-")[1] || "US").toUpperCase();
  const s0 = store.get("cakeservings.v1") || {};
  const v = { shape: s0.shape || "round", size: s0.size || 8, style: s0.style || "party", per: s0.per ?? 4, cur: s0.cur || REGION_CURRENCY[region] || "USD" };

  host.classList.add("calc");
  host.innerHTML = `
    <div class="calc-fields">
      <label class="field">Shape <select name="shape"><option value="round">Round</option><option value="square">Square</option></select></label>
      <label class="field">Tin size <select name="size"></select></label>
      <label class="field">Slice size <select name="style"><option value="party">Party (about 1½ × 2 in)</option><option value="wedding">Wedding (about 1 × 2 in)</option></select></label>
      <label class="field">Currency <select name="cur">${CURRENCIES.map(c => `<option>${c}</option>`).join("")}</select></label>
      <label class="field">Price per serving <input type="number" name="per" min="0" step="0.25" inputmode="decimal"></label>
    </div>
    <div class="calc-result" aria-live="polite"></div>`;
  const $ = s => host.querySelector(s);

  function sizes() {
    const sel = $('select[name="size"]');
    sel.innerHTML = Object.keys(CHART[v.shape]).map(n => `<option value="${n}">${n} in (${Math.round(n * 2.54)} cm)</option>`).join("");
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
      <div class="result-hero"><span class="label">${esc(v.size)} in ${v.shape} cake</span><span class="date">${n} servings</span></div>
      <p class="result-sub">${party} party or ${wedding} wedding servings for a two-layer cake about 4 in (10 cm) tall.${per > 0 ? ` At ${esc(fmt.format(per))} a serving the cake is ${esc(fmt.format(per * n))}.` : ""}</p>`;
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
